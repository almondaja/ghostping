"use client";

import { EDGES, NODE_DEFINITIONS, type NodeId, type NodeSnapshot } from "@/lib/simulation/types";

function position(id: NodeId) {
  return NODE_DEFINITIONS.find((node) => node.id === id);
}

export function TopologyMap({ nodes }: { nodes: NodeSnapshot[] }) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return (
    <div className="bench-grid overflow-x-auto border-b border-paper/10">
      <svg
        viewBox="0 0 680 350"
        className="h-auto w-full min-w-[560px]"
        role="img"
        aria-labelledby="topology-title topology-description"
      >
        <title id="topology-title">Simulated network topology</title>
        <desc id="topology-description">Load balancer to web to API, with cache, database, and queue connections. Text and symbols identify every node status.</desc>
        {EDGES.map((edge) => {
          const from = position(edge.from);
          const to = position(edge.to);
          if (!from || !to) return null;
          const fromNode = byId.get(edge.from);
          const toNode = byId.get(edge.to);
          const disrupted = fromNode?.status !== "up" || toNode?.status !== "up";
          return (
            <g key={`${edge.from}-${edge.to}`}>
              <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#3B4938" strokeWidth="3" />
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={disrupted ? "#E06C75" : "#E0A458"}
                strokeWidth="2"
                strokeDasharray="3 12"
                className="ping-pulse"
              />
            </g>
          );
        })}
        {nodes.map((node) => {
          const definition = position(node.id);
          if (!definition) return null;
          const statusLabel = node.status === "down" ? "GHOST / DOWN" : node.status === "degraded" ? "DEGRADED" : "UP";
          const statusIcon = node.status === "down" ? "×" : node.status === "degraded" ? "!" : "✓";
          const stroke = node.status === "down" ? "#E06C75" : node.status === "degraded" ? "#E0A458" : "#63B57A";
          return (
            <g
              key={node.id}
              transform={`translate(${definition.x - 62} ${definition.y - 38})`}
              tabIndex={0}
              role="img"
              aria-label={`${node.name}: ${statusLabel}. Latency ${node.latency} milliseconds. Error rate ${node.errorRate} percent.${node.dependencyDown ? " Down because of a dependency." : ""}`}
              className={node.ghost ? "ghost-node" : undefined}
            >
              <title>{`${node.name} — ${statusLabel}`}</title>
              <rect width="124" height="76" rx="9" fill="#1A2018" stroke={stroke} strokeWidth="2" strokeDasharray={node.ghost ? "5 4" : undefined} />
              <text x="12" y="20" fill="#F2EBDD" fontSize="12" fontFamily="var(--font-plex-mono)" fontWeight="500">{definition.shortName}</text>
              <text x="12" y="39" fill={stroke} fontSize="10" fontFamily="var(--font-plex-mono)">{statusIcon} {statusLabel}</text>
              <text x="12" y="55" fill="#A3AC9B" fontSize="9" fontFamily="var(--font-plex-mono)">{node.latency} ms / {node.errorRate}% loss</text>
              <text x="12" y="69" fill="#A3AC9B" fontSize="8" fontFamily="var(--font-plex-mono)">{node.faultTypes.length > 0 ? node.faultTypes.join(", ") : "no active fault"}</text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-paper/10 px-4 py-2 font-mono text-[10px] text-muted">
        <span><span className="text-board">✓</span> UP</span>
        <span><span className="text-copper">!</span> DEGRADED</span>
        <span><span className="text-danger">×</span> GHOST / DOWN</span>
        <span>Pulse = simulated ping</span>
      </div>
    </div>
  );
}
