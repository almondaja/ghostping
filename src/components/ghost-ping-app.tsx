"use client";

import { useRef, useState } from "react";
import { Bit } from "./bit";
import { ChaosPanel } from "./chaos-panel";
import { IncidentLog } from "./incident-log";
import { MetricsPanel } from "./metrics-panel";
import { PostmortemPanel } from "./postmortem-panel";
import { TopologyMap } from "./topology-map";
import { useSimulation } from "@/hooks/use-simulation";
import type { Speed } from "@/lib/simulation/types";

const SPEEDS: Speed[] = [1, 5, 20];
type MobileTab = "map" | "chaos" | "metrics";

export function GhostPingApp() {
  const { snapshot, historyLength, replayIndex, error, send } = useSimulation();
  const [mobileTab, setMobileTab] = useState<MobileTab>("map");
  const seedRef = useRef<HTMLInputElement>(null);

  if (!snapshot) {
    return <div role={error ? "alert" : undefined} className="flex min-h-screen items-center justify-center p-6 text-center font-mono text-sm text-muted">{error ?? "Loading…"}</div>;
  }

  const isReplay = replayIndex !== null;
  const fallbackSeed = snapshot.seed;
  const replayValue = replayIndex ?? Math.max(0, historyLength - 1);
  const bitMessage = snapshot.mission.status === "running"
    ? snapshot.mission.hint
    : snapshot.mission.status === "complete"
      ? `Mission score ${snapshot.mission.score}. Compare detection time and false alarms, then tune the rule.`
      : snapshot.alerts.some((alert) => !alert.falsePositive)
        ? "An incident was detected. Inspect the timeline and try a stricter rule."
        : "Simulation is running. Choose a mission or inject a fault.";
  const visibility = (tab: MobileTab) => mobileTab === tab ? "block" : "hidden lg:block";

  function resetSimulation() {
    const seed = seedRef.current?.valueAsNumber;
    send({ type: "reset", seed: seed !== undefined && Number.isFinite(seed) ? seed : fallbackSeed });
  }

  return (
    <div className="min-h-screen bg-bench text-paper">
      <header className="border-b border-paper/10">
        <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-3xl">
              <p className="font-mono text-xs text-copper">GhostPing / network lab</p>
              <h1 className="text-balance mt-3 font-serif text-4xl leading-[1.05] text-paper sm:text-5xl">Break the network.<span className="mt-2 block text-muted">Can your alerts catch the ghost?</span></h1>
            </div>
            <a href="https://website-audrey-raymond.vercel.app/" target="_blank" rel="noopener noreferrer" className="min-h-11 rounded-md border border-paper/15 px-4 py-2 font-mono text-xs text-paper transition-colors hover:border-copper hover:text-copper">Audrey Raymond’s portfolio</a>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] text-muted">
            <span className="rounded-full border border-copper/40 px-3 py-1 text-copper">Simulation: no real servers are monitored</span>
            <span>Seed {snapshot.seed}</span>
            <span data-testid="simulation-tick" data-tick={snapshot.tick}>t+{snapshot.tick}s</span>
            <span>{isReplay ? `Replay frame ${replayValue + 1} / ${historyLength}` : snapshot.running ? "Live" : "Paused"}</span>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6">
        {error && <div role="alert" className="mb-4 rounded-md border border-danger/60 bg-danger/10 p-3 font-mono text-xs text-paper">{error}</div>}

        <section aria-label="Simulation controls" className="mb-4 rounded-xl border border-paper/10 bg-panel p-3">
          <div className="flex flex-wrap items-end gap-2">
            <button type="button" onClick={() => send({ type: snapshot.running && !isReplay ? "pause" : "play" })} className="min-h-11 rounded-md bg-copper px-4 py-2 font-mono text-xs font-medium text-bench transition-colors hover:bg-paper">
              {snapshot.running && !isReplay ? "Pause" : "Play"}
            </button>
            <div role="group" aria-label="Simulation speed" className="flex gap-1">
              {SPEEDS.map((speed) => (
                <button key={speed} type="button" aria-pressed={snapshot.speed === speed} onClick={() => send({ type: "speed", speed })} className={`min-h-11 rounded-md border px-3 py-2 font-mono text-xs transition-colors ${snapshot.speed === speed ? "border-board text-board" : "border-paper/15 text-muted hover:border-copper hover:text-paper"}`}>{speed}×</button>
              ))}
            </div>
            <button type="button" onClick={resetSimulation} className="min-h-11 rounded-md border border-paper/15 px-4 py-2 font-mono text-xs text-paper transition-colors hover:border-copper hover:text-copper">Reset</button>
            <label htmlFor="simulation-seed" className="font-mono text-[10px] text-muted">
              Seed
              <input ref={seedRef} key={snapshot.seed} id="simulation-seed" type="number" defaultValue={snapshot.seed} className="mt-1 block w-28 rounded-md border border-paper/15 bg-bench px-3 py-2 font-mono text-sm text-paper" autoComplete="off" />
            </label>
          </div>
        </section>

        <nav aria-label="GhostPing views" className="mb-4 flex gap-2 lg:hidden">
          {(["map", "chaos", "metrics"] as MobileTab[]).map((tab) => (
            <button key={tab} type="button" aria-pressed={mobileTab === tab} onClick={() => setMobileTab(tab)} className={`min-h-11 flex-1 rounded-md border px-3 py-2 font-mono text-xs capitalize transition-colors ${mobileTab === tab ? "border-copper text-copper" : "border-paper/15 text-muted"}`}>{tab}</button>
          ))}
        </nav>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className={visibility("map")} aria-labelledby="map-heading">
            <div className="overflow-hidden rounded-xl border border-paper/10 bg-panel">
              <div className="flex flex-wrap items-baseline justify-between gap-2 p-4">
                <h2 id="map-heading" className="font-serif text-2xl text-paper">Topology map</h2>
                <span className="font-mono text-[10px] text-muted">{isReplay ? "Historical snapshot" : "Live simulation"}</span>
              </div>
              <TopologyMap nodes={snapshot.nodes} />
              <div className="px-4 pb-4"><Bit message={bitMessage} /></div>
            </div>
            <div className="mt-3 rounded-xl border border-paper/10 bg-panel p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="incident-replay" className="font-mono text-xs text-paper">Incident replay</label>
                <button type="button" disabled={!isReplay} onClick={() => send({ type: "live" })} className="min-h-11 rounded-md border border-paper/15 px-3 py-2 font-mono text-[11px] text-paper transition-colors hover:border-copper disabled:cursor-not-allowed disabled:opacity-40">Back to live</button>
              </div>
              <input id="incident-replay" type="range" min="0" max={Math.max(0, historyLength - 1)} value={replayValue} disabled={historyLength < 2} onChange={(event) => send({ type: "seek", index: Number(event.currentTarget.value) })} className="mt-3 w-full accent-copper" />
              <p className="mt-2 text-xs leading-relaxed text-muted">Drag to inspect the latest 300 ticks. Replay pauses the live simulation.</p>
            </div>
          </section>
          <aside className={visibility("chaos")} aria-label="Chaos controls"><ChaosPanel snapshot={snapshot} send={send} /></aside>
        </div>

        <div className={`${visibility("metrics")} mt-4 space-y-4`}>
          <MetricsPanel snapshot={snapshot} />
          <IncidentLog snapshot={snapshot} />
          <PostmortemPanel snapshot={snapshot} />
        </div>
      </main>

      <footer className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-6 font-mono text-[10px] text-muted sm:px-6">
        <span>GhostPing v1 / deterministic browser simulation</span>
        <a href="https://website-audrey-raymond.vercel.app/" target="_blank" rel="noopener noreferrer" className="min-h-11 py-2 text-copper transition-colors hover:text-paper">Back to portfolio</a>
      </footer>
    </div>
  );
}


