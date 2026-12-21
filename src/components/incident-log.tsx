import type { SimulationSnapshot } from "@/lib/simulation/types";

export function IncidentLog({ snapshot }: { snapshot: SimulationSnapshot }) {
  const incidents = [...snapshot.incidents].sort((a, b) => b.start - a.start).slice(0, 12);
  const alerts = [...snapshot.alerts].reverse().slice(0, 12);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section aria-labelledby="incidents-heading" className="rounded-xl border border-paper/10 bg-panel p-4">
        <h2 id="incidents-heading" className="font-serif text-2xl text-paper">Incident timeline</h2>
        {incidents.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No incidents yet. Inject a fault to start the timeline.</p>
        ) : (
          <ol className="mt-4 space-y-3">
            {incidents.map((incident) => (
              <li key={incident.id} className="border-l border-copper/60 pl-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-xs text-paper">{incident.type.replaceAll("_", " ")} / {incident.node.toUpperCase()}</p>
                  <span className={`font-mono text-[10px] ${incident.resolved ? "text-board" : "text-danger"}`}>{incident.resolved ? "Resolved" : "Active"}</span>
                </div>
                <p className="mt-1 font-mono text-[10px] text-muted">Start {incident.start}s / {incident.detectedAt === null ? "Not detected" : `Detected ${incident.detectedAt}s`}{incident.end === null ? "" : ` / End ${incident.end}s`}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
      <section aria-labelledby="alerts-heading" className="rounded-xl border border-paper/10 bg-panel p-4">
        <h2 id="alerts-heading" className="font-serif text-2xl text-paper">Alert log</h2>
        {alerts.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No alerts yet. Tune the rule and try a mission.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {alerts.map((alert) => (
              <li key={alert.id} className="border-l border-paper/20 pl-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] text-copper">t+{alert.time}s / {alert.node.toUpperCase()}</p>
                  <span className={`font-mono text-[10px] ${alert.falsePositive ? "text-copper" : "text-board"}`}>{alert.falsePositive ? "False positive" : "Incident linked"}</span>
                </div>
                <p className="mt-1 text-sm leading-snug text-muted">{alert.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
