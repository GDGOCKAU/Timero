export function GdgMark() {
  return <g fill="none" strokeWidth="15" strokeLinecap="round">
    <path d="M17 23 34 11" stroke="#EA4335" />
    <path d="M13 27 34 42" stroke="#4285F4" />
    <path d="M74 30 57 42" stroke="#FBBC04" />
    <path d="M57 11 78 26" stroke="#34A853" />
  </g>
}

export function GdgLogo({ size = 28, className = '' }) {
  return <svg className={className} width={size} height={size} viewBox="0 -15 92 83" aria-hidden="true">
    <GdgMark />
  </svg>
}
