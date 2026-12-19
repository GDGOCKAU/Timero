export function GdgMark() {
  return <g fill="none" strokeWidth="15" strokeLinecap="round">
    <path d="M17 23 34 11" stroke="#EA4335" />
    <path d="M13 27 34 42" stroke="#4285F4" />
    <path d="M74 30 57 42" stroke="#FBBC04" />
    <path d="M57 11 78 26" stroke="#34A853" />
  </g>
}

export function GdgLogo({ size = 28, className = '' }) {
  const strokes = [
    ['M118 282L327 117', '#F43032'], ['M118 282L327 438', '#5E95FC'],
    ['M855 275L646 440', '#FABF09'], ['M855 275L646 119', '#3DAB65'],
  ]
  return <svg className={className} width={size} height={size * 557 / 973} viewBox="0 0 973 557"
    fill="none" strokeLinecap="round" aria-hidden="true">
    <g stroke="#282D2C" strokeWidth="210">
      {strokes.map(([path]) => <path key={path} d={path} />)}
    </g>
    <g strokeWidth="181">
      {strokes.map(([path, color]) => <path key={path} d={path} stroke={color} />)}
    </g>
  </svg>
}
