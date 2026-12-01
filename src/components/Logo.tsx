/** FABRIQ wordmark. The Q is a washer drum: ring, door glass, and a tail that reads as a turning cycle. */
export function QMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="15" cy="15" r="11.5" fill="none" stroke="currentColor" strokeWidth="3.2" />
      <circle cx="15" cy="15" r="5.2" fill="var(--sage)" />
      <path d="M21.5 21.5 Q25 24.5 29.5 25.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-[2px] text-[22px] font-extrabold tracking-[0.04em] leading-none" aria-label="FABRIQ">
      <span aria-hidden="true">FABRI</span>
      <QMark size={24} className="translate-y-[1px]" />
    </span>
  );
}
