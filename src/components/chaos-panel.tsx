"use client";

import type { FormEvent } from "react";
import { MISSIONS } from "@/lib/simulation/missions";
import { NODE_DEFINITIONS, type FaultType, type NodeId } from "@/lib/simulation/types";
import type { SimulationSnapshot } from "@/lib/simulation/types";
import type { WorkerRequest } from "@/workers/simulation.worker";

const FAULT_LABELS: Record<FaultType, string> = {
  latency: "Latency spike",
  packet_loss: "Packet loss",
  downtime: "Downtime",
  flapping: "Flapping",
  memory_leak: "Memory leak",
};

const fieldClass = "mt-1 w-full rounded-md border border-paper/15 bg-bench px-3 py-2 font-mono text-sm text-paper";

function numberFrom(data: FormData, name: string, fallback: number): number {
  const value = Number(data.get(name));
  return Number.isFinite(value) ? value : fallback;
}

export function ChaosPanel({ snapshot, send }: { snapshot: SimulationSnapshot; send: (request: WorkerRequest) => void }) {
  function inject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    send({
      type: "inject",
      fault: {
        type: String(data.get("faultType")) as FaultType,
        target: String(data.get("target")) as NodeId,
        intensity: numberFrom(data, "intensity", 65),
        duration: numberFrom(data, "duration", 60),
      },
    });
  }

  function applyRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    send({
      type: "rule",
      rule: {
        threshold: numberFrom(data, "threshold", snapshot.rule.threshold),
        consecutive: numberFrom(data, "consecutive", snapshot.rule.consecutive),
        window: numberFrom(data, "window", snapshot.rule.window),
      },
    });
  }

  return (
    <div className="space-y-5">
      <section aria-labelledby="chaos-heading" className="rounded-xl border border-paper/10 bg-panel p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="chaos-heading" className="font-serif text-2xl text-paper">Chaos</h2>
          <span className="font-mono text-[10px] text-copper">Manual fault</span>
        </div>
        <form onSubmit={inject} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="font-mono text-[11px] text-muted" htmlFor="fault-type">
              Fault type
              <select id="fault-type" name="faultType" defaultValue="latency" className={fieldClass} autoComplete="off">
                {Object.entries(FAULT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="font-mono text-[11px] text-muted" htmlFor="fault-target">
              Target
              <select id="fault-target" name="target" aria-label="Target" defaultValue="api" className={fieldClass} autoComplete="off">
                {NODE_DEFINITIONS.map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="font-mono text-[11px] text-muted" htmlFor="fault-intensity">
              Intensity (1–100)
              <input id="fault-intensity" name="intensity" type="number" min="1" max="100" defaultValue="65" className={fieldClass} autoComplete="off" />
            </label>
            <label className="font-mono text-[11px] text-muted" htmlFor="fault-duration">
              Duration (seconds)
              <input id="fault-duration" name="duration" type="number" min="1" max="3600" defaultValue="60" className={fieldClass} autoComplete="off" />
            </label>
          </div>
          <button type="submit" className="min-h-11 w-full rounded-md bg-copper px-4 py-2 font-mono text-xs font-medium text-bench transition-colors hover:bg-paper">
            Inject fault
          </button>
        </form>
      </section>

      <section aria-labelledby="rule-heading" className="rounded-xl border border-paper/10 bg-panel p-4">
        <h2 id="rule-heading" className="font-serif text-2xl text-paper">Alert rule</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Alert after the consecutive count is reached inside the run window. Down and lost probes always count as failures.</p>
        <form key={`${snapshot.rule.threshold}-${snapshot.rule.consecutive}-${snapshot.rule.window}`} onSubmit={applyRule} className="mt-4 grid grid-cols-3 gap-2">
          <label className="font-mono text-[10px] text-muted" htmlFor="rule-threshold">
            Threshold (ms)
            <input id="rule-threshold" name="threshold" type="number" min="1" max="10000" defaultValue={snapshot.rule.threshold} className={fieldClass} autoComplete="off" />
          </label>
          <label className="font-mono text-[10px] text-muted" htmlFor="rule-consecutive">
            Consecutive
            <input id="rule-consecutive" name="consecutive" type="number" min="1" max="20" defaultValue={snapshot.rule.consecutive} className={fieldClass} autoComplete="off" />
          </label>
          <label className="font-mono text-[10px] text-muted" htmlFor="rule-window">
            Window (s)
            <input id="rule-window" name="window" type="number" min="1" max="3600" defaultValue={snapshot.rule.window} className={fieldClass} autoComplete="off" />
          </label>
          <button type="submit" className="col-span-3 min-h-11 rounded-md border border-copper/60 px-4 py-2 font-mono text-xs text-copper transition-colors hover:bg-copper hover:text-bench">
            Apply rule
          </button>
        </form>
      </section>

      <section aria-labelledby="missions-heading" className="rounded-xl border border-paper/10 bg-panel p-4">
        <h2 id="missions-heading" className="font-serif text-2xl text-paper">Missions</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Start a scenario. Score rewards fast detection and penalizes false alarms or misses.</p>
        <div className="mt-4 grid gap-2">
          {MISSIONS.map((mission) => {
            const active = snapshot.mission.id === mission.id && snapshot.mission.status !== "idle";
            return (
              <button
                key={mission.id}
                type="button"
                aria-pressed={active}
                onClick={() => send({ type: "mission", mission })}
                className={`min-h-11 rounded-md border px-3 py-2 text-left transition-colors ${active ? "border-board bg-board/10" : "border-paper/15 hover:border-copper"}`}
              >
                <span className="block font-mono text-xs text-paper">{mission.name}</span>
                <span className="mt-1 block font-mono text-[10px] text-muted">{FAULT_LABELS[mission.faultType]} / {NODE_DEFINITIONS.find((node) => node.id === mission.target)?.name}</span>
              </button>
            );
          })}
        </div>
        <div data-testid="mission-status" className="mt-4 border-t border-paper/10 pt-3 font-mono text-xs text-muted" aria-live="polite">
          <span>Mission status: </span>
          <span className="text-paper">{snapshot.mission.status}</span>
          {snapshot.mission.status === "complete" && <span className="ml-2 text-board">Score {snapshot.mission.score}</span>}
        </div>
      </section>
    </div>
  );
}

