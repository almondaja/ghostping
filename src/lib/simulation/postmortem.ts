import { NODE_DEFINITIONS } from "./types";
import type { SimulationSnapshot } from "./types";

export function createPostmortem(snapshot: SimulationSnapshot): string {
  const incident = [...snapshot.incidents].sort((a, b) => b.start - a.start)[0];
  if (!incident) {
    return "# GhostPing postmortem\n\nNo incidents have been recorded. Inject a fault or start a mission to generate a report.";
  }
  const root = NODE_DEFINITIONS.find((node) => node.id === incident.node)?.name ?? incident.node;
  const affected = snapshot.nodes.filter((node) => node.status !== "up").map((node) => node.name);
  const detection = incident.detectedAt === null ? "Not detected" : `${incident.detectedAt - incident.start}s after incident start`;
  const suggestion = incident.detectedAt === null
    ? "Lower the latency threshold, use two consecutive failures, and keep the window at 10 seconds or less."
    : incident.type === "flapping"
      ? "Use a short window and a recovery hold-down to prevent repeated flapping alerts."
      : "Keep the current rule and review the dependency path for cascade alerts.";
  return [
    "# GhostPing postmortem",
    "",
    "## Root cause",
    `- ${root}: ${incident.type.replaceAll("_", " ")}`,
    "",
    "## Impact",
    `- Affected nodes: ${affected.length > 0 ? affected.join(", ") : "none currently degraded"}`,
    `- Incident started at simulated second ${incident.start}`,
    "",
    "## Detection",
    `- ${detection}`,
    `- Alert: ${incident.alertId ?? "none"}`,
    "",
    "## Suggested rule",
    suggestion,
    "",
    "Simulation only: no real servers were monitored.",
  ].join("\n");
}
