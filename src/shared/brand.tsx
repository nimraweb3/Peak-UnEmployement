export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="23" fill="#ff621f" />
      <path
        d="M11 21v6m6-12v18m7-23v28m7-21v14m6-10v6"
        stroke="#120f0c"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand ${compact ? "brand-compact" : ""}`}>
      <BrandMark />
      <span className="brand-wordmark">
        Peak <span>Unemployment</span>
      </span>
    </span>
  );
}
