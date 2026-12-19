export const CAMPUS_STORY_HEIGHT = 13

export function RoofMount({ width, y = 0, stone }) {
  return <g transform={y ? `translate(0 ${y})` : undefined}>
    <path d={`M${-width} 2l3-4h${width * 2 - 6}l3 4v3H${-width}Z`}
      fill={stone} stroke="#a67a60" strokeWidth=".9" strokeLinejoin="round" />
    <path d={`M${-width + 1} 2h${width * 2 - 2}`} stroke="#fff0d9" strokeWidth=".8" />
  </g>
}

export function CampusBuildingMaterials({ id }) {
  return <defs>
    <linearGradient id={`${id}-stone`} x1="0" x2="0" y1="0" y2="1">
      <stop stopColor="#fff5dd" /><stop offset=".48" stopColor="#f5d5ac" /><stop offset="1" stopColor="#c99470" />
    </linearGradient>
    <linearGradient id={`${id}-window`} x1="0" x2="0" y1="0" y2="1">
      <stop stopColor="#fff3b4" /><stop offset=".63" stopColor="#ffcf6f" /><stop offset="1" stopColor="#f1a75c" />
    </linearGradient>
    <linearGradient id={`${id}-cool-window`} x1="0" x2="0" y1="0" y2="1">
      <stop stopColor="#c4edf3" /><stop offset=".56" stopColor="#83b9cc" /><stop offset="1" stopColor="#608da8" />
    </linearGradient>
  </defs>
}

export function BuildingCaption({ label, maxed, offset = 0 }) {
  const width = Math.max(63, label.length * 5.25)
  return <g transform={offset ? `translate(0 ${offset})` : undefined} className="architecture-name">
    <rect x={-width / 2} y="6" width={width} height="15" rx="7.5" fill="#30394d" />
    <text x="0" y="16.5" fill="white" textAnchor="middle" fontSize="9" fontWeight="750">{label}</text>
    {maxed && <g>
      <rect x="-27" y="24" width="54" height="10" rx="5" fill="#ffdd86" />
      <text x="0" y="31.2" textAnchor="middle" fill="#533a28" fontSize="6.8" fontWeight="800">MAX LEVEL</text>
    </g>}
  </g>
}

export function CampusEntrance({ glass, trim, stage = 1, steps = true }) {
  return <g>
    <path d="M-10 0v-17l2-3H8l2 3V0Z" fill="#795f53" stroke={trim} strokeWidth="2.3" />
    <path className="campus-window" d="M-7.5-.7v-15l1.8-2h11.4l1.8 2v15Z" fill={glass} />
    <path d="M0-17V0m-2.6-7h.6m4 0h.6" stroke="#6a5851" strokeWidth="1.1" strokeLinecap="round" />
    <path d="m-6-12 3-3m5 5 3-3" stroke="#fff7db" strokeWidth="1" opacity=".86" />
    <path d="M-10.5-17h21" stroke="#fff5de" strokeWidth="1.15" />
    {steps && <CampusSteps stage={stage} />}
  </g>
}

export function CampusSteps({ stage = 1 }) {
  return <g>
    <path d="M-10 0H10l2 3H-12Z" fill="#f8e4c5" stroke="#bc9272" strokeWidth=".65" />
    <path d="M-12 3H12l1.5 2.8h-27Z" fill="#e7bd98" stroke="#bc9272" strokeWidth=".65" />
    {stage >= 3 && <path d="M-13.5 5.8h27l1.5 2.4h-30Z" fill="#f0cfa9" stroke="#bc9272" strokeWidth=".65" />}
  </g>
}

export function CampusPlanter({ x, y, scale = 1, flowers = false }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cy="4" rx="10" ry="3.5" fill="#435338" opacity=".25" />
    <path d="M-9-1H9L7 4Q0 7-7 4Z" fill="#ae6d47" />
    <path d="M-8 0Q0 4 8 0L7 2Q0 5-7 2Z" fill="#e3a369" />
    <path d="M-9 0C-15-2-10-9-6-8-5-15 4-15 6-9 12-11 15-3 10 0 6 4-5 3-9 0Z" fill="#548740" />
    <path d="M-8-3Q-13-7-5-8-3-14 2-12 7-12 6-7 12-8 10-3 5 0-8-3Z" fill="#86b84c" />
    <path d="M-5-6q1-4 4-4m5 3 2 1" fill="none" stroke="#b7d875" strokeWidth="1.25" strokeLinecap="round" />
    {flowers && <path d="M-4-5h.1m5-3h.1m4 4h.1" stroke="#ffd384" strokeWidth="2.45" strokeLinecap="round" />}
  </g>
}
