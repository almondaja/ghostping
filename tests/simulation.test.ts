import { describe, expect, it } from "vitest";
import {
  advanceSimulation,
  createSimulation,
  injectFault,
  setAlertRule,
  startMission,
} from "@/lib/simulation/engine";
import { calculateMetrics, percentile } from "@/lib/simulation/metrics";
import { MISSIONS } from "@/lib/simulation/missions";
import type { Incident, NodeId, NodeStatus, Probe, Sample } from "@/lib/simulation/types";

function makeProbe(node: NodeId, latency: number | null, error = false, status: NodeStatus = "up"): Probe {
  return { time: 1, node, latency, error, status };
}

function makeSample(probes: Probe[]): Sample {
  return { time: 1, latency: 0, errorRate: 0, uptime: 0, probes };
}

function makeIncident(overrides: Partial<Incident>): Incident {
  return {
    id: "incident-test",
    faultId: "fault-test",
    node: "api",
    type: "latency",
    start: 0,
    end: null,
    detectedAt: null,
    alertId: null,
    resolved: false,
    ...overrides,
  };
}

describe("deterministic simulation", () => {
  it("returns identical results for the same seed and fault sequence", () => {
    const run = (seed: number) => {
      const initial = injectFault(createSimulation(seed), {
        type: "packet_loss",
        target: "api",
        intensity: 70,
        duration: 30,
      });
      return advanceSimulation(initial, 30);
    };
    expect(run(123)).toEqual(run(123));
    expect(run(123).samples).not.toEqual(run(124).samples);
  });

  it("cascades database downtime to the dependent API", () => {
    const initial = injectFault(createSimulation(1), {
      type: "downtime",
      target: "db",
      intensity: 100,
      duration: 10,
    });
    const state = advanceSimulation(initial, 1);
    expect(state.nodes.find((node) => node.id === "db")?.status).toBe("down");
    const api = state.nodes.find((node) => node.id === "api");
    expect(api?.status).toBe("down");
    expect(api?.dependencyDown).toBe(true);
  });

  it("worsens memory usage while a leak is active", () => {
    const initial = injectFault(createSimulation(1), {
      type: "memory_leak",
      target: "db",
      intensity: 85,
      duration: 30,
    });
    const state = advanceSimulation(initial, 10);
    expect(state.nodes.find((node) => node.id === "db")?.memory).toBeGreaterThan(0);
  });
});

describe("metrics", () => {
  it("uses nearest-rank percentiles and probe-based uptime/error rate", () => {
    const sample = makeSample([
      makeProbe("api", 10),
      makeProbe("web", 20),
      makeProbe("db", 30),
      makeProbe("cache", null, true, "down"),
    ]);
    const metrics = calculateMetrics([sample], []);
    expect(metrics.uptime).toBe(75);
    expect(metrics.errorRate).toBe(25);
    expect(metrics.p50).toBe(20);
    expect(metrics.p95).toBe(30);
    expect(metrics.p99).toBe(30);
    expect(percentile([10, 20, 30, 40], 50)).toBe(20);
  });

  it("calculates MTTD and MTTR from incident timestamps", () => {
    const incidents = [
      makeIncident({ id: "a", start: 2, detectedAt: 5, end: 10, resolved: true }),
      makeIncident({ id: "b", start: 4, detectedAt: 8, end: 12, resolved: true }),
    ];
    const metrics = calculateMetrics([], incidents);
    expect(metrics.mttd).toBe(3.5);
    expect(metrics.mttr).toBe(8);
  });
});

describe("alert rules", () => {
  it("requires consecutive failures and records detection time", () => {
    let state = createSimulation(1, { threshold: 50, consecutive: 2, window: 5 });
    state = injectFault(state, { type: "latency", target: "api", intensity: 20, duration: 10 });
    state = advanceSimulation(state, 1);
    expect(state.alerts).toHaveLength(0);
    state = advanceSimulation(state, 1);
    expect(state.alerts).toHaveLength(1);
    expect(state.incidents[0]?.detectedAt).toBe(2);
    expect(state.alerts[0]?.falsePositive).toBe(false);
  });

  it("resets a run that exceeds the configured window", () => {
    let state = createSimulation(1, { threshold: 50, consecutive: 3, window: 1 });
    state = injectFault(state, { type: "latency", target: "api", intensity: 20, duration: 10 });
    state = advanceSimulation(state, 5);
    expect(state.alerts).toHaveLength(0);
  });

  it("marks threshold alerts without an active incident as false positives", () => {
    let state = createSimulation(1, { threshold: 1, consecutive: 1, window: 5 });
    state = setAlertRule(state, state.rule);
    state = advanceSimulation(state, 1);
    expect(state.alerts.length).toBeGreaterThan(0);
    expect(state.alerts.every((alert) => alert.falsePositive)).toBe(true);
  });
});

describe("missions", () => {
  it("completes a mission and assigns a bounded score", () => {
    const mission = MISSIONS[0];
    if (!mission) throw new Error("Missing mission fixture");
    const state = advanceSimulation(startMission(createSimulation(7), mission), mission.duration + 1);
    expect(state.mission.status).toBe("complete");
    expect(state.mission.score).toBeGreaterThanOrEqual(0);
    expect(state.incidents[0]?.resolved).toBe(true);
  });
});
