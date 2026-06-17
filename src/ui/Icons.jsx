// Tiny SVG icons used across the UI. Kept inline so they're styleable via currentColor.

export function TruckSilhouette({ size = 22, className = '', ...rest }) {
  // Side view of a Cat-style haul truck — cab forward-left, tapered dump bed
  // with spill guard arching forward, dual rear wheels, single front wheel.
  return (
    <svg
      width={size}
      height={size * 0.55}
      viewBox="0 0 48 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      strokeLinecap="round"
      className={className}
      aria-hidden
      {...rest}
    >
      {/* spill guard arching forward over the cab */}
      <path d="M 13 4 L 30 4 L 38 10 L 14 10 Z" fill="currentColor" fillOpacity="0.35"/>
      {/* dump bed (tapered: top wider than floor) */}
      <path d="M 14 10 L 38 10 L 36 17 L 16 17 Z" fill="currentColor" fillOpacity="0.55"/>
      {/* cab */}
      <rect x="32" y="11" width="6" height="6" fill="currentColor" fillOpacity="0.85"/>
      {/* chassis */}
      <rect x="6" y="17" width="36" height="3" fill="currentColor" fillOpacity="0.7"/>
      {/* wheels */}
      <circle cx="13" cy="22" r="3.2" fill="currentColor"/>
      <circle cx="22" cy="22" r="3.2" fill="currentColor"/>
      <circle cx="37" cy="22" r="3.2" fill="currentColor"/>
      {/* exhaust stack */}
      <rect x="28" y="3" width="1.6" height="8" fill="currentColor" fillOpacity="0.8"/>
    </svg>
  );
}

export function PhaseGlyph({ phase, size = 10 }) {
  // Small visual cue paired with the phase label. Each phase has a distinct shape.
  const common = { width: size, height: size, viewBox: '0 0 10 10', 'aria-hidden': true };
  switch (phase) {
    case 'queued':
      return <svg {...common}><circle cx="5" cy="5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.4"/></svg>;
    case 'travel':
      return <svg {...common}><path d="M 1 5 L 9 5 M 6 2 L 9 5 L 6 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
    case 'align':
      return <svg {...common}><path d="M 9 5 L 1 5 M 4 2 L 1 5 L 4 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
    case 'dumping':
      return <svg {...common}><path d="M 1 2 L 9 2 L 9 6 L 5 9 L 1 6 Z" fill="currentColor"/></svg>;
    case 'exit':
      return <svg {...common}><path d="M 2 5 L 8 5 M 5 2 L 8 5 L 5 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/><rect x="1" y="1" width="1.2" height="8" fill="currentColor"/></svg>;
    case 'done':
      return <svg {...common}><path d="M 2 5 L 4.5 7.5 L 8.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
    default:
      return null;
  }
}

export function IconChip({ children, className = '' }) {
  return (
    <span className={`icon-chip ${className}`}>
      {children}
    </span>
  );
}
