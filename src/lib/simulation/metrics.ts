import type { Incident, Sample } from "./types";

export interface Metrics {
  uptime: number;
  errorRate: number;
  p50: number;
  p95: number;
  p99: number;
  mttd: number | null;
  mttr: number | null;
}

export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.max(0, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[index] ?? 0;
}

function rounded(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calculateMetrics(samples: readonly Sample[], incidents: readonly Incident[]): Metrics {
  const probes = samples.flatMap((sample) => sample.probes);
  const successful = probes.filter((probe) => !probe.error && probe.latency !== null);
  const latencies = successful.map((probe) => probe.latency as number);
  const detected = incidents.filter((incident) => incident.detectedAt !== null);
  const resolved = incidents.filter((incident) => incident.end !== null);
  const mean = (values: number[]) => values.length === 0 ? null : rounded(values.reduce((sum, value) => sum + value, 0) / values.length);

  return {
    uptime: probes.length === 0 ? 100 : rounded((successful.length / probes.length) * 100),
    errorRate: probes.length === 0 ? 0 : rounded(((probes.length - successful.length) / probes.length) * 100),
    p50: rounded(percentile(latencies, 50)),
    p95: rounded(percentile(latencies, 95)),
    p99: rounded(percentile(latencies, 99)),
    mttd: mean(detected.map((incident) => (incident.detectedAt as number) - incident.start)),
    mttr: mean(resolved.map((incident) => (incident.end as number) - incident.start)),
  };
}
