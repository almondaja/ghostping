# GhostPing

**Break the network. Can your alerts catch the ghost?**

GhostPing is a browser-only network monitoring game. A fictional topology is simulated locally, faults are injected deliberately, and you tune alert rules to detect incidents quickly without generating too many false alarms. Down servers become transparent “ghosts” on the topology map.

> **Simulation: no real servers are monitored.** No backend, API key, account, database, email notification, WebSocket, or Docker service is required.

## Features

- Deterministic seeded simulation with play/pause, reset, and 1x/5x/20x speeds.
- Latency spikes, packet loss, downtime, flapping, and gradually worsening memory leaks.
- Dependency-aware cascade failures: database or web failure can take the API down.
- Editable alert threshold, consecutive-failure count, and time window.
- Uptime, error rate, p50/p95/p99 latency, MTTD, and MTTR with definitions in the UI.
- Four scored missions: Slow Ghost, Flapping Phantom, Domino Database, and Silent Leak.
- Bounded incident replay, automatic template-based postmortems with Markdown copy, and Bit watchkeeper hints.
- Responsive Map/Chaos/Metrics tabs, keyboard focus states, textual status symbols, and reduced-motion support.

## Technology

Next.js static export, React, strict TypeScript, Tailwind CSS, Chart.js, a pure TypeScript simulation engine running in a Web Worker, Vitest, and Playwright.

## Metric definitions

- **Uptime:** successful probes divided by all probes, multiplied by 100.
- **Error rate:** failed probes divided by all probes, multiplied by 100.
- **Latency percentiles:** nearest-rank percentiles over successful probe latency values in the retained sample window.
- **MTTD:** mean time from incident start to the first linked alert, for detected incidents.
- **MTTR:** mean time from incident start to resolution, for resolved incidents.
- The engine retains at most 180 samples, 80 alerts, 80 incidents, and 300 replay snapshots. Replay covers the latest 300 simulated ticks.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

`npm run build` writes the static site to `out/`. The E2E suite covers the main fault-injection flow, a complete scored mission, console errors, and responsive screenshots at 360, 768, and 1440 pixels. The soak test runs 600 simulated ticks at 20x and checks bounded retention and browser heap usage after garbage collection.

## Version 1 limitations

- The topology and servers are fictional; GhostPing does not monitor real infrastructure.
- No accounts, persistent storage, real notifications, backend API, WebSocket server, or Docker deployment is included.
- Replay and metrics are limited to the bounded in-memory windows described above.
- Postmortems are deterministic templates, not AI-generated analysis.
