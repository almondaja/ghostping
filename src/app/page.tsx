"use client";

import dynamic from "next/dynamic";

const GhostPingApp = dynamic(
  () => import("@/components/ghost-ping-app").then((module) => module.GhostPingApp),
  {
    ssr: false,
    loading: () => <div className="flex min-h-screen items-center justify-center font-mono text-sm text-muted">Loading…</div>,
  },
);

export default function Home() {
  return <GhostPingApp />;
}
