import type { MissionDefinition } from "./types";

export const MISSIONS: readonly MissionDefinition[] = [
  {
    id: "slow-ghost",
    name: "Slow Ghost",
    description: "A latency spike hides inside the API path. Catch it before the alarm storm.",
    target: "api",
    faultType: "latency",
    intensity: 65,
    duration: 90,
    hint: "Watch API latency, not just the map. Two bad probes should be enough.",
  },
  {
    id: "flapping-phantom",
    name: "Flapping Phantom",
    description: "The cache keeps appearing and disappearing. Separate signal from noise.",
    target: "cache",
    faultType: "flapping",
    intensity: 80,
    duration: 100,
    hint: "Flapping needs a short window; a long consecutive run will miss the ghost.",
  },
  {
    id: "domino-database",
    name: "Domino Database",
    description: "Database downtime should cascade into API. Find the root cause, not just the symptom.",
    target: "db",
    faultType: "downtime",
    intensity: 100,
    duration: 80,
    hint: "Database is the root. API may go down because it depends on it.",
  },
  {
    id: "silent-leak",
    name: "Silent Leak",
    description: "Memory creeps upward until the database becomes a ghost. Detect the trend early.",
    target: "db",
    faultType: "memory_leak",
    intensity: 85,
    duration: 150,
    hint: "Memory is climbing slowly. A patient threshold catches the leak before downtime.",
  },
];

export function getMission(id: string): MissionDefinition | undefined {
  return MISSIONS.find((mission) => mission.id === id);
}
