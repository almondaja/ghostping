"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_RULE, type SimulationSnapshot } from "@/lib/simulation/types";
import type { WorkerRequest, WorkerResponse } from "@/workers/simulation.worker";

export function useSimulation() {
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(null);
  const [historyLength, setHistoryLength] = useState(0);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    let cancelled = false;
    let worker: Worker;
    try {
      worker = new Worker(new URL("../workers/simulation.worker.ts", import.meta.url), { type: "module" });
    } catch {
      queueMicrotask(() => {
        if (!cancelled) setError("Web Worker is unavailable. Open GhostPing in a current browser.");
      });
      return () => { cancelled = true; };
    }
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      if (cancelled) return;
      const response = event.data;
      if (response.type === "error") {
        setError(response.message);
        return;
      }
      setSnapshot(response.snapshot);
      setHistoryLength(response.historyLength);
      setReplayIndex(response.replayIndex);
      setError(null);
    };
    worker.onerror = (event) => {
      if (!cancelled) setError(event.message || "Simulation worker failed to load.");
    };
    const request: WorkerRequest = { type: "init", seed: 42, rule: DEFAULT_RULE };
    worker.postMessage(request);
    return () => {
      cancelled = true;
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const send = useCallback((request: WorkerRequest) => {
    workerRef.current?.postMessage(request);
  }, []);

  return { snapshot, historyLength, replayIndex, error, send };
}
