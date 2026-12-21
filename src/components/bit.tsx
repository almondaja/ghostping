export function Bit({ message }: { message: string }) {
  return (
    <div className="mt-4 flex items-start gap-3 border-t border-paper/10 pt-4" role="status" aria-live="polite">
      <svg viewBox="0 0 48 48" className="h-11 w-11 shrink-0" aria-hidden="true">
        <rect x="7" y="10" width="34" height="28" rx="8" fill="#1A2018" stroke="#63B57A" strokeWidth="2" />
        <path d="M24 4v6M15 10l-3-5M33 10l3-5" stroke="#E0A458" strokeWidth="2" strokeLinecap="round" />
        <circle cx="17" cy="23" r="3" fill="#F2EBDD" />
        <circle cx="31" cy="23" r="3" fill="#F2EBDD" />
        <path d="M17 31h14" stroke="#E0A458" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div className="min-w-0">
        <p className="font-mono text-[11px] text-board">Bit / watchkeeper</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">{message}</p>
      </div>
    </div>
  );
}
