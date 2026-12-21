"use client";

import { useState } from "react";
import { createPostmortem } from "@/lib/simulation/postmortem";
import type { SimulationSnapshot } from "@/lib/simulation/types";

export function PostmortemPanel({ snapshot }: { snapshot: SimulationSnapshot }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const markdown = createPostmortem(snapshot);

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <section aria-labelledby="postmortem-heading" className="rounded-xl border border-paper/10 bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="postmortem-heading" className="font-serif text-2xl text-paper">Automatic postmortem</h2>
          <p className="mt-1 text-sm text-muted">Template-generated from the latest incident. No AI or API.</p>
        </div>
        <button type="button" onClick={copyMarkdown} className="min-h-11 rounded-md border border-copper/60 px-4 py-2 font-mono text-xs text-copper transition-colors hover:bg-copper hover:text-bench">Copy Markdown</button>
      </div>
      <p className="mt-3 font-mono text-[11px] text-board" aria-live="polite">{copyState === "copied" ? "Markdown copied." : copyState === "error" ? "Clipboard unavailable. Select the report and copy it manually." : ""}</p>
      <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-bench p-4 font-mono text-xs leading-relaxed text-muted">{markdown}</pre>
    </section>
  );
}
