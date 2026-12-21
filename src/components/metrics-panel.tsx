"use client";

import Chart from "chart.js/auto";
import { useEffect, useRef } from "react";
import { calculateMetrics } from "@/lib/simulation/metrics";
import type { Sample, SimulationSnapshot } from "@/lib/simulation/types";

const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

function MetricsChart({ samples }: { samples: Sample[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const chart = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels: [],
        datasets: [
          { label: "Latency (ms)", data: [], borderColor: "#E0A458", backgroundColor: "#E0A458", yAxisID: "y", tension: 0.25, pointRadius: 0 },
          { label: "Error rate (%)", data: [], borderColor: "#63B57A", backgroundColor: "#63B57A", yAxisID: "y1", tension: 0.25, pointRadius: 0 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { labels: { color: "#A3AC9B", boxWidth: 12, font: { family: "IBM Plex Mono", size: 10 } } },
        },
        scales: {
          x: { ticks: { color: "#A3AC9B", maxTicksLimit: 6, font: { family: "IBM Plex Mono", size: 9 } }, grid: { color: "rgba(242,235,221,0.07)" } },
          y: { beginAtZero: true, ticks: { color: "#A3AC9B", font: { family: "IBM Plex Mono", size: 9 } }, grid: { color: "rgba(242,235,221,0.07)" }, title: { display: true, text: "ms", color: "#A3AC9B" } },
          y1: { beginAtZero: true, max: 100, position: "right", ticks: { color: "#A3AC9B", font: { family: "IBM Plex Mono", size: 9 } }, grid: { drawOnChartArea: false }, title: { display: true, text: "%", color: "#A3AC9B" } },
        },
      },
    });
    chartRef.current = chart;
    return () => {
      chart.destroy();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const recent = samples.slice(-60);
    chart.data.labels = recent.map((sample) => `${sample.time}s`);
    chart.data.datasets[0].data = recent.map((sample) => sample.latency);
    chart.data.datasets[1].data = recent.map((sample) => sample.errorRate);
    chart.update("none");
  }, [samples]);

  return <div className="h-56 w-full"><canvas ref={canvasRef} role="img" aria-label="Line chart of simulated latency in milliseconds and error rate in percent over time" /></div>;
}

export function MetricsPanel({ snapshot }: { snapshot: SimulationSnapshot }) {
  const metrics = calculateMetrics(snapshot.samples, snapshot.incidents);
  const items = [
    { label: "Uptime", value: `${numberFormat.format(metrics.uptime)}%`, definition: "Successful probes ÷ all probes." },
    { label: "Error rate", value: `${numberFormat.format(metrics.errorRate)}%`, definition: "Failed probes ÷ all probes." },
    { label: "p50 latency", value: `${numberFormat.format(metrics.p50)} ms`, definition: "Nearest-rank median of successful probes." },
    { label: "p95 latency", value: `${numberFormat.format(metrics.p95)} ms`, definition: "95th nearest-rank percentile." },
    { label: "p99 latency", value: `${numberFormat.format(metrics.p99)} ms`, definition: "99th nearest-rank percentile." },
    { label: "MTTD", value: metrics.mttd === null ? "—" : `${numberFormat.format(metrics.mttd)} s`, definition: "Mean first-alert delay for detected incidents." },
    { label: "MTTR", value: metrics.mttr === null ? "—" : `${numberFormat.format(metrics.mttr)} s`, definition: "Mean duration of resolved incidents." },
  ];
  return (
    <section aria-labelledby="metrics-heading" className="rounded-xl border border-paper/10 bg-panel p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="metrics-heading" className="font-serif text-2xl text-paper">Metrics</h2>
        <span className="font-mono text-[10px] text-muted">Last {Math.min(snapshot.samples.length, 60)} samples / simulated seconds</span>
      </div>
      <div className="mt-4"><MetricsChart samples={snapshot.samples} /></div>
      <dl className="mt-5 grid grid-cols-2 overflow-hidden rounded-lg border border-paper/10 sm:grid-cols-4 xl:grid-cols-7">
        {items.map((item) => (
          <div key={item.label} className="min-w-0 border-b border-r border-paper/10 p-3 last:border-r-0">
            <dt className="font-mono text-[10px] text-muted">{item.label}</dt>
            <dd className="tabular mt-1 font-mono text-lg text-paper">{item.value}</dd>
            <dd className="mt-1 text-[11px] leading-snug text-muted">{item.definition}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
