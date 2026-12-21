export const NODE_IDS = ["lb", "web", "api", "cache", "db", "queue"] as const;
export type NodeId = (typeof NODE_IDS)[number];
export type FaultType = "latency" | "packet_loss" | "downtime" | "flapping" | "memory_leak";
export type NodeStatus = "up" | "degraded" | "down";
export type Speed = 1 | 5 | 20;
export type MissionId = "slow-ghost" | "flapping-phantom" | "domino-database" | "silent-leak";

export interface NodeDefinition {
  id: NodeId;
  name: string;
  shortName: string;
  baseLatency: number;
  x: number;
  y: number;
  dependencies: readonly NodeId[];
}

export const NODE_DEFINITIONS: readonly NodeDefinition[] = [
  { id: "lb", name: "Load balancer", shortName: "LB", baseLatency: 8, x: 76, y: 174, dependencies: [] },
  { id: "web", name: "Web", shortName: "WEB", baseLatency: 12, x: 226, y: 174, dependencies: ["lb"] },
  { id: "api", name: "API", shortName: "API", baseLatency: 18, x: 386, y: 174, dependencies: ["web", "db"] },
  { id: "cache", name: "Cache", shortName: "CACHE", baseLatency: 6, x: 570, y: 72, dependencies: [] },
  { id: "db", name: "Database", shortName: "DB", baseLatency: 14, x: 570, y: 174, dependencies: [] },
  { id: "queue", name: "Queue", shortName: "QUEUE", baseLatency: 10, x: 570, y: 282, dependencies: [] },
];

export const EDGES: readonly { from: NodeId; to: NodeId }[] = [
  { from: "lb", to: "web" },
  { from: "web", to: "api" },
  { from: "api", to: "cache" },
  { from: "api", to: "db" },
  { from: "api", to: "queue" },
];

export interface FaultInput {
  type: FaultType;
  target: NodeId;
  intensity: number;
  duration: number;
}

export interface ActiveFault extends FaultInput {
  id: string;
  start: number;
  end: number;
}

export interface ProbeResult {
  error: boolean;
  latency: number | null;
}

export interface Probe extends ProbeResult {
  time: number;
  node: NodeId;
  status: NodeStatus;
}

export interface Sample {
  time: number;
  latency: number;
  errorRate: number;
  uptime: number;
  probes: Probe[];
}

export interface NodeSnapshot {
  id: NodeId;
  name: string;
  status: NodeStatus;
  latency: number;
  errorRate: number;
  memory: number;
  ghost: boolean;
  dependencyDown: boolean;
  faultTypes: FaultType[];
}

export interface NodeRuntime extends NodeSnapshot {
  ownStatus: NodeStatus;
  recent: ProbeResult[];
  lossProbability: number;
  latencyBoost: number;
}

export interface AlertRule {
  threshold: number;
  consecutive: number;
  window: number;
}

export interface AlertEvent {
  id: string;
  time: number;
  node: NodeId;
  message: string;
  falsePositive: boolean;
  incidentId: string | null;
}

export interface Incident {
  id: string;
  faultId: string;
  node: NodeId;
  type: FaultType;
  start: number;
  end: number | null;
  detectedAt: number | null;
  alertId: string | null;
  resolved: boolean;
}

export interface AlertRun {
  count: number;
  start: number;
  last: number;
  alerted: boolean;
}

export interface MissionDefinition {
  id: MissionId;
  name: string;
  description: string;
  target: NodeId;
  faultType: FaultType;
  intensity: number;
  duration: number;
  hint: string;
}

export interface MissionState {
  id: MissionId | null;
  status: "idle" | "running" | "complete";
  startedAt: number;
  endedAt: number | null;
  incidentId: string | null;
  falseAlarms: number;
  missed: number;
  score: number;
  hint: string;
}

export interface SimulationState {
  tick: number;
  seed: number;
  rngState: number;
  running: boolean;
  speed: Speed;
  nodes: NodeRuntime[];
  faults: ActiveFault[];
  samples: Sample[];
  alerts: AlertEvent[];
  incidents: Incident[];
  rule: AlertRule;
  alertRuns: Record<NodeId, AlertRun>;
  nextId: number;
  mission: MissionState;
}

export interface SimulationSnapshot {
  tick: number;
  seed: number;
  running: boolean;
  speed: Speed;
  nodes: NodeSnapshot[];
  samples: Sample[];
  alerts: AlertEvent[];
  incidents: Incident[];
  rule: AlertRule;
  faults: ActiveFault[];
  mission: MissionState;
}

export const DEFAULT_RULE: AlertRule = { threshold: 80, consecutive: 2, window: 12 };
export const MAX_SAMPLES = 180;
export const MAX_ALERTS = 80;
export const MAX_INCIDENTS = 80;
export const MAX_HISTORY = 300;

export const IDLE_MISSION: MissionState = {
  id: null,
  status: "idle",
  startedAt: 0,
  endedAt: null,
  incidentId: null,
  falseAlarms: 0,
  missed: 0,
  score: 0,
  hint: "Choose a mission or inject a fault yourself.",
};
