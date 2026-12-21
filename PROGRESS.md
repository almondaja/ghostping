# GhostPing progress

## Stage 1 — Plan

- [x] Project is a sibling of `portfolio/` and uses Next.js static export.
- [x] Topology: load balancer → web → API; API connects to cache, database, and queue.
- [x] Deterministic fixed one-second ticks with a seeded PRNG and play/pause, 1x/5x/20x, reset.
- [x] Faults: latency spike, packet loss, downtime, flapping, and gradually worsening memory leak.
- [x] Database or web dependency failure cascades to API; map exposes textual status as well as color.
- [x] Alert rule: latency threshold, consecutive failing probes, and maximum run window.
- [x] Metrics: uptime = successful probes / all probes; error rate = failed probes / all probes.
- [x] Percentiles use nearest-rank on successful latency samples: sorted[ceil(p / 100 × n) - 1].
- [x] MTTD = mean(first alert time - incident start) for detected incidents; MTTR = mean(end - start) for resolved incidents.
- [x] Bounded history, alert log, and incident log keep long-running sessions memory-stable.
- [x] UI: IoT bench palette, Newsreader + IBM Plex Mono, SVG topology, Chart.js, mobile Map/Chaos/Metrics tabs, keyboard and reduced-motion support.
- [x] Missions, replay, template postmortem, and Bit hints are browser-only; no backend, API key, environment variable, WebSocket, or Docker required.

## Stage 2 — Core engine and tests

- [x] Pure deterministic simulation engine and Web Worker loop.
- [x] Vitest coverage for seed reproducibility, dependency cascade, metrics, alert rules, missions, and duration expiry.
- [x] Typecheck and lint pass; 10 unit tests pass.

## Stage 3 — UI and differentiators

- [x] Responsive IoT workbench UI with topology map, Chaos controls, Chart.js metrics, incident/alert logs, and metric definitions.
- [x] Four missions with scoring, bounded incident replay, template postmortem with Markdown copy, and Bit hints.
- [x] Keyboard focus, textual status/symbols, reduced-motion CSS, and portfolio link included.

## Stage 4 — Verification

- [x] Lint, strict typecheck, 11 Vitest tests, and Next.js static production build pass.
- [x] Playwright main flow, complete Domino Database mission, console checks, and 360/768/1440 px screenshots pass.
- [x] Soak test: 600 simulated ticks at 20x; replay maximum 299; heap after GC 11,787,632 to 12,172,628 bytes.
- [x] Initial soak-test CDP response-shape error was corrected; final soak test passes.

## Stage 5–7 — Publish and portfolio

- [x] Public GitHub repository created and pushed: https://github.com/almondaja/ghostping
- [x] Vercel production deployment ready and HTTP 200 verified: https://ghostping-eta.vercel.app/
- [x] Live Playwright flow passed: fault detection, complete Domino Database mission (score 980), clean console.
- [x] Portfolio branch pushed; lint/build passed; pull request opened without merge: https://github.com/almondaja/portfolio/pull/3





