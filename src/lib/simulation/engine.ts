import {
  DEFAULT_RULE,
  IDLE_MISSION,
  MAX_ALERTS,
  MAX_INCIDENTS,
  MAX_SAMPLES,
  NODE_DEFINITIONS,
  NODE_IDS,
  type AlertEvent,
  type AlertRule,
  type AlertRun,
  type ActiveFault,
  type FaultInput,
  type MissionDefinition,
  type NodeId,
  type NodeRuntime,
  type NodeStatus,
  type Probe,
  type Sample,
  type SimulationSnapshot,
  type SimulationState,
} from "./types";

function definition(id: NodeId) {
  const found = NODE_DEFINITIONS.find((node) => node.id === id);
  if (!found) throw new Error(`Unknown node: ${id}`);
  return found;
}

function emptyRuns(): Record<NodeId, AlertRun> {
  return Object.fromEntries(
    NODE_IDS.map((id) => [id, { count: 0, start: 0, last: 0, alerted: false }]),
  ) as Record<NodeId, AlertRun>;
}

export function normalizeRule(rule: AlertRule): AlertRule {
  return {
    threshold: clamp(rule.threshold, 80, 1, 10000),
    consecutive: clamp(rule.consecutive, 2, 1, 20),
    window: clamp(rule.window, 12, 1, 3600),
  };
}

function initialSample(nodes: NodeRuntime[]): Sample {
  const probes: Probe[] = nodes.map((node) => ({
    time: 0,
    node: node.id,
    status: "up",
    error: false,
    latency: node.latency,
  }));
  const average = probes.reduce((sum, probe) => sum + (probe.latency ?? 0), 0) / probes.length;
  return { time: 0, latency: Math.round(average), errorRate: 0, uptime: 100, probes };
}

export function createSimulation(seed = 42, rule: AlertRule = DEFAULT_RULE): SimulationState {
  const normalizedSeed = Number.isFinite(seed) ? Math.floor(seed) >>> 0 : 42;
  const nodes: NodeRuntime[] = NODE_DEFINITIONS.map((node) => ({
    id: node.id,
    name: node.name,
    status: "up",
    latency: node.baseLatency,
    errorRate: 0,
    memory: 0,
    ghost: false,
    dependencyDown: false,
    faultTypes: [],
    ownStatus: "up",
    recent: [],
    lossProbability: 0,
    latencyBoost: 0,
  }));
  return {
    tick: 0,
    seed: normalizedSeed,
    rngState: normalizedSeed || 0x9e3779b9,
    running: true,
    speed: 1,
    nodes,
    faults: [],
    samples: [initialSample(nodes)],
    alerts: [],
    incidents: [],
    rule: normalizeRule(rule),
    alertRuns: emptyRuns(),
    nextId: 1,
    mission: { ...IDLE_MISSION },
  };
}

function cloneState(state: SimulationState): SimulationState {
  return {
    ...state,
    nodes: state.nodes.map((node) => ({
      ...node,
      recent: [...node.recent],
      faultTypes: [...node.faultTypes],
    })),
    faults: state.faults.map((fault) => ({ ...fault })),
    samples: [...state.samples],
    alerts: [...state.alerts],
    incidents: state.incidents.map((incident) => ({ ...incident })),
    rule: { ...state.rule },
    alertRuns: Object.fromEntries(
      NODE_IDS.map((id) => [id, { ...state.alertRuns[id] }]),
    ) as Record<NodeId, AlertRun>,
    mission: { ...state.mission },
  };
}

function random(state: SimulationState): number {
  state.rngState = (state.rngState + 0x6d2b79f5) >>> 0;
  let value = state.rngState;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function rounded(value: number): number {
  return Math.round(value * 10) / 10;
}

function applyFaults(state: SimulationState): void {
  for (const node of state.nodes) {
    node.ownStatus = "up";
    node.dependencyDown = false;
    node.faultTypes = [];
    node.lossProbability = 0;
    node.latencyBoost = 0;
  }

  for (const node of state.nodes) {
    const leaking = state.faults.some((fault) => fault.target === node.id && fault.type === "memory_leak");
    if (!leaking) node.memory = Math.max(0, node.memory - 2);
  }

  for (const fault of state.faults) {
    const node = state.nodes.find((candidate) => candidate.id === fault.target);
    if (!node) continue;
    node.faultTypes.push(fault.type);
    switch (fault.type) {
      case "latency":
        node.latencyBoost += fault.intensity * 4;
        break;
      case "packet_loss":
        node.lossProbability = Math.min(0.9, node.lossProbability + (fault.intensity / 100) * 0.85);
        break;
      case "downtime":
        node.ownStatus = "down";
        break;
      case "flapping": {
        const period = Math.max(2, Math.round(8 - fault.intensity / 20));
        const phaseLength = Math.max(1, Math.floor(period / 2));
        const phase = Math.floor((state.tick - fault.start) / phaseLength) % 2;
        if (phase === 1) node.ownStatus = "down";
        break;
      }
      case "memory_leak":
        node.memory = Math.min(100, node.memory + 0.15 + (fault.intensity / 100) * 0.65);
        if (node.memory >= 95) node.ownStatus = "down";
        break;
    }
  }

  for (const node of state.nodes) {
    const base = definition(node.id).baseLatency;
    if (node.ownStatus !== "down" && (node.latencyBoost > base * 0.6 || node.lossProbability > 0 || node.memory > 50)) {
      node.ownStatus = "degraded";
    }
    if (node.memory >= 95) node.ownStatus = "down";
  }

  const effective = new Map<NodeId, { status: NodeStatus; dependencyDown: boolean }>();
  const visiting = new Set<NodeId>();
  const resolve = (id: NodeId): { status: NodeStatus; dependencyDown: boolean } => {
    const cached = effective.get(id);
    if (cached) return cached;
    if (visiting.has(id)) return { status: "down", dependencyDown: true };
    visiting.add(id);
    const node = state.nodes.find((candidate) => candidate.id === id);
    if (!node) throw new Error(`Unknown node: ${id}`);
    let dependencyDown = false;
    for (const dependency of definition(id).dependencies) {
      if (resolve(dependency).status === "down") dependencyDown = true;
    }
    visiting.delete(id);
    const result = {
      status: (node.ownStatus === "down" || dependencyDown ? "down" : node.ownStatus) as NodeStatus,
      dependencyDown,
    };
    effective.set(id, result);
    return result;
  };

  for (const node of state.nodes) {
    const result = resolve(node.id);
    node.status = result.status;
    node.dependencyDown = result.dependencyDown && node.ownStatus !== "down";
    node.ghost = result.status === "down";
  }
}

function probeNodes(state: SimulationState): void {
  const probes: Probe[] = [];
  for (const node of state.nodes) {
    let error = false;
    let latency: number | null = null;
    if (node.status === "down") {
      error = true;
    } else {
      const lost = random(state) < node.lossProbability;
      if (lost) {
        error = true;
      } else {
        const base = definition(node.id).baseLatency;
        const jitter = (random(state) - 0.5) * Math.max(2, base * 0.3);
        const leakLatency = node.memory > 70 ? (node.memory - 70) * 2 : 0;
        latency = Math.max(1, Math.round(base + node.latencyBoost + jitter + leakLatency));
      }
    }
    const result = { error, latency };
    node.recent = [...node.recent, result].slice(-10);
    node.errorRate = rounded((node.recent.filter((probe) => probe.error).length / node.recent.length) * 100);
    node.latency = latency ?? 0;
    probes.push({ time: state.tick, node: node.id, status: node.status, ...result });
  }

  const successful = probes.filter((probe) => !probe.error && probe.latency !== null);
  const average = successful.length === 0 ? 0 : successful.reduce((sum, probe) => sum + (probe.latency as number), 0) / successful.length;
  const sample: Sample = {
    time: state.tick,
    latency: Math.round(average),
    errorRate: rounded(((probes.length - successful.length) / probes.length) * 100),
    uptime: rounded((successful.length / probes.length) * 100),
    probes,
  };
  state.samples = [...state.samples, sample].slice(-MAX_SAMPLES);
}

function dependsOn(node: NodeId, ancestor: NodeId, seen = new Set<NodeId>()): boolean {
  if (node === ancestor) return true;
  if (seen.has(node)) return false;
  seen.add(node);
  return definition(node).dependencies.some((dependency) => dependsOn(dependency, ancestor, seen));
}

function evaluateAlerts(state: SimulationState): void {
  const sample = state.samples[state.samples.length - 1];
  if (!sample) return;
  for (const node of state.nodes) {
    const probe = sample.probes.find((candidate) => candidate.node === node.id);
    if (!probe) continue;
    const run = state.alertRuns[node.id];
    const failing = probe.status === "down" || probe.error || (probe.latency !== null && probe.latency > state.rule.threshold);
    if (!failing) {
      run.count = 0;
      run.start = state.tick;
      run.last = state.tick;
      run.alerted = false;
      continue;
    }
    if (run.count === 0 || state.tick - run.last !== 1 || state.tick - run.start > state.rule.window) {
      run.count = 0;
      run.start = state.tick;
      run.alerted = false;
    }
    run.count += 1;
    run.last = state.tick;
    if (run.count < state.rule.consecutive || state.tick - run.start > state.rule.window || run.alerted) continue;
    run.alerted = true;

    const incident = state.incidents.find((candidate) => !candidate.resolved && dependsOn(node.id, candidate.node));
    const id = state.nextId++;
    const message = probe.status === "down"
      ? `${node.name} is down${node.dependencyDown ? " because a dependency is down" : ""}`
      : probe.error
        ? `${node.name} lost a probe`
        : `${node.name} latency ${probe.latency} ms exceeds ${state.rule.threshold} ms`;
    const alert: AlertEvent = {
      id: `alert-${id}`,
      time: state.tick,
      node: node.id,
      message,
      falsePositive: !incident,
      incidentId: incident?.id ?? null,
    };
    state.alerts = [...state.alerts, alert].slice(-MAX_ALERTS);
    if (incident && incident.detectedAt === null) {
      incident.detectedAt = state.tick;
      incident.alertId = alert.id;
    }
    if (!incident && state.mission.status === "running") state.mission.falseAlarms += 1;
  }
}

function clamp(value: number, fallback: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

function expireFaults(state: SimulationState): void {
  const expired = state.faults.filter((fault) => state.tick > fault.end);
  if (expired.length === 0) return;
  const expiredIds = new Set(expired.map((fault) => fault.id));
  state.faults = state.faults.filter((fault) => !expiredIds.has(fault.id));
  for (const incident of state.incidents) {
    if (expiredIds.has(incident.faultId) && !incident.resolved) {
      incident.end = expired.find((fault) => fault.id === incident.faultId)?.end ?? state.tick;
      incident.resolved = true;
    }
  }
}

function completeMissionIfNeeded(state: SimulationState): void {
  if (state.mission.status !== "running" || !state.mission.incidentId) return;
  const incident = state.incidents.find((candidate) => candidate.id === state.mission.incidentId);
  if (!incident?.resolved) return;
  const detectionSeconds = incident.detectedAt === null ? null : incident.detectedAt - incident.start;
  const missed = detectionSeconds === null ? 1 : 0;
  const score = Math.max(0, Math.round(1000 - (detectionSeconds ?? 0) * 10 - state.mission.falseAlarms * 75 - missed * 150));
  state.mission = {
    ...state.mission,
    status: "complete",
    endedAt: incident.end ?? state.tick,
    missed,
    score,
    hint: missed
      ? "Mission complete with a missed incident. Lower the threshold or shorten the alert window."
      : "Mission complete. Compare detection time and false alarms, then tune the rule.",
  };
}

export function injectFault(state: SimulationState, input: FaultInput): SimulationState {
  definition(input.target);
  const id = state.nextId;
  const intensity = clamp(input.intensity, 50, 1, 100);
  const duration = clamp(input.duration, 30, 1, 3600);
  const fault: ActiveFault = {
    id: `fault-${id}`,
    type: input.type,
    target: input.target,
    intensity,
    duration,
    start: state.tick,
    end: state.tick + duration,
  };
  const incident = {
    id: `incident-${id}`,
    faultId: fault.id,
    node: input.target,
    type: input.type,
    start: state.tick,
    end: null,
    detectedAt: null,
    alertId: null,
    resolved: false,
  };
  return {
    ...state,
    nextId: id + 1,
    faults: [...state.faults, fault],
    incidents: [...state.incidents, incident].slice(-MAX_INCIDENTS),
  };
}

export function startMission(state: SimulationState, mission: MissionDefinition): SimulationState {
  const reset = createSimulation(state.seed, state.rule);
  reset.speed = state.speed;
  const withFault = injectFault(reset, {
    type: mission.faultType,
    target: mission.target,
    intensity: mission.intensity,
    duration: mission.duration,
  });
  const incident = withFault.incidents[withFault.incidents.length - 1];
  return {
    ...withFault,
    mission: {
      id: mission.id,
      status: "running",
      startedAt: 0,
      endedAt: null,
      incidentId: incident?.id ?? null,
      falseAlarms: 0,
      missed: 0,
      score: 0,
      hint: mission.hint,
    },
  };
}

export function setAlertRule(state: SimulationState, rule: AlertRule): SimulationState {
  return { ...state, rule: normalizeRule(rule), alertRuns: emptyRuns() };
}

function stepSimulation(state: SimulationState): SimulationState {
  const next = cloneState(state);
  next.tick += 1;
  expireFaults(next);
  applyFaults(next);
  probeNodes(next);
  evaluateAlerts(next);
  completeMissionIfNeeded(next);
  return next;
}

export function advanceSimulation(state: SimulationState, steps = 1): SimulationState {
  let next = state;
  const count = Number.isFinite(steps) ? Math.max(0, Math.floor(steps)) : 0;
  for (let index = 0; index < count; index += 1) next = stepSimulation(next);
  return next;
}

export function simulationSnapshot(state: SimulationState): SimulationSnapshot {
  return {
    tick: state.tick,
    seed: state.seed,
    running: state.running,
    speed: state.speed,
    nodes: state.nodes.map((node) => ({
      id: node.id,
      name: node.name,
      status: node.status,
      latency: node.latency,
      errorRate: node.errorRate,
      memory: node.memory,
      ghost: node.ghost,
      dependencyDown: node.dependencyDown,
      faultTypes: [...node.faultTypes],
    })),
    samples: state.samples,
    alerts: state.alerts,
    incidents: state.incidents,
    rule: { ...state.rule },
    faults: state.faults.map((fault) => ({ ...fault })),
    mission: { ...state.mission },
  };
}




