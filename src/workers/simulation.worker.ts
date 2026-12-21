/// <reference lib="webworker" />
import {
  advanceSimulation,
  createSimulation,
  injectFault,
  setAlertRule,
  simulationSnapshot,
  startMission,
} from "@/lib/simulation/engine";
import {
  DEFAULT_RULE,
  MAX_HISTORY,
  type AlertRule,
  type FaultInput,
  type MissionDefinition,
  type Speed,
  type SimulationSnapshot,
} from "@/lib/simulation/types";

export type WorkerRequest =
  | { type: "init"; seed: number; rule: AlertRule }
  | { type: "play" }
  | { type: "pause" }
  | { type: "speed"; speed: Speed }
  | { type: "reset"; seed: number; rule?: AlertRule }
  | { type: "inject"; fault: FaultInput }
  | { type: "rule"; rule: AlertRule }
  | { type: "mission"; mission: MissionDefinition }
  | { type: "seek"; index: number }
  | { type: "live" };

export type WorkerResponse =
  | { type: "snapshot"; snapshot: SimulationSnapshot; historyLength: number; replayIndex: number | null }
  | { type: "error"; message: string };

let state = createSimulation(42, DEFAULT_RULE);
let history: SimulationSnapshot[] = [simulationSnapshot(state)];
let replayIndex: number | null = null;
let accumulator = 0;

function publish(): void {
  const snapshot = replayIndex === null ? simulationSnapshot(state) : history[replayIndex] ?? simulationSnapshot(state);
  const response: WorkerResponse = {
    type: "snapshot",
    snapshot,
    historyLength: history.length,
    replayIndex,
  };
  self.postMessage(response);
}

function record(): void {
  history = [...history, simulationSnapshot(state)].slice(-MAX_HISTORY);
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const request = event.data;
    switch (request.type) {
      case "init":
        state = createSimulation(request.seed, request.rule);
        history = [simulationSnapshot(state)];
        replayIndex = null;
        accumulator = 0;
        break;
      case "play":
        state = { ...state, running: true };
        replayIndex = null;
        accumulator = 0;
        break;
      case "pause":
        state = { ...state, running: false };
        replayIndex = null;
        accumulator = 0;
        break;
      case "speed":
        state = { ...state, speed: request.speed };
        break;
      case "reset":
        state = createSimulation(request.seed, request.rule ?? state.rule);
        history = [simulationSnapshot(state)];
        replayIndex = null;
        accumulator = 0;
        break;
      case "inject":
        state = injectFault(state, request.fault);
        replayIndex = null;
        record();
        break;
      case "rule":
        state = setAlertRule(state, request.rule);
        break;
      case "mission":
        state = startMission(state, request.mission);
        history = [simulationSnapshot(state)];
        replayIndex = null;
        accumulator = 0;
        break;
      case "seek": {
        const index = Math.max(0, Math.min(Math.round(request.index), history.length - 1));
        replayIndex = index;
        state = { ...state, running: false };
        accumulator = 0;
        publish();
        return;
      }
      case "live":
        replayIndex = null;
        state = { ...state, running: true };
        accumulator = 0;
        break;
    }
    publish();
  } catch (error) {
    const response: WorkerResponse = {
      type: "error",
      message: error instanceof Error ? error.message : "Simulation request failed.",
    };
    self.postMessage(response);
  }
};

setInterval(() => {
  if (!state.running || replayIndex !== null) {
    accumulator = 0;
    return;
  }
  accumulator += state.speed * 0.1;
  let steps = Math.floor(accumulator);
  if (steps === 0) return;
  accumulator -= steps;
  // Do not catch up hundreds of ticks after a suspended browser tab.
  steps = Math.min(steps, 20);
  accumulator = 0;
  for (let index = 0; index < steps; index += 1) {
    state = advanceSimulation(state, 1);
    record();
  }
  publish();
}, 100);
