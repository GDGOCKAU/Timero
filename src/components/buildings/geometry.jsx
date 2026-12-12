const COS = Math.cos(Math.PI / 6)
const SIN = 0.5
const OX = 210
const OY = 248

export function project(x, y, z) {
  return [OX + (x - y) * COS, OY + (x + y) * SIN - z]
}

export function pts(list) {
  return list
    .map(([x, y, z]) => project(x, y, z).map((n) => n.toFixed(1)).join(','))
    .join(' ')
}

export function Box({ x = 0, y = 0, z = 0, w = 40, d = 40, h = 40, left, right, top }) {
  return (
    <g>
      <polygon
        points={pts([
          [x, y, z],
          [x, y + d, z],
          [x, y + d, z + h],
          [x, y, z + h],
        ])}
        fill={left}
      />
      <polygon
        points={pts([
          [x, y, z],
          [x + w, y, z],
          [x + w, y, z + h],
          [x, y, z + h],
        ])}
        fill={right}
      />
      <polygon
        points={pts([
          [x, y, z + h],
          [x + w, y, z + h],
          [x + w, y + d, z + h],
          [x, y + d, z + h],
        ])}
        fill={top}
      />
    </g>
  )
}

export function bands({ x, y, z, w, h, rows, color, face = 'right' }) {
  const items = []
  const step = h / rows
  for (let i = 0; i < rows; i += 1) {
    const zz = z + step * 0.28 + i * step
    const bh = Math.max(3, step * 0.22)
    const points =
      face === 'right'
        ? pts([
            [x + w * 0.12, y - 0.6, zz],
            [x + w * 0.88, y - 0.6, zz],
            [x + w * 0.88, y - 0.6, zz + bh],
            [x + w * 0.12, y - 0.6, zz + bh],
          ])
        : pts([
            [x - 0.6, y + dSafe(w) * 0, z],
          ])
    if (face === 'right') {
      items.push(<polygon key={`${face}-${i}`} className="glow" points={points} fill={color} />)
    }
  }
  return items
}

function dSafe() {
  return 0
}

export function leftBands({ x, y, z, d, h, rows, color }) {
  const items = []
  const step = h / rows
  for (let i = 0; i < rows; i += 1) {
    const zz = z + step * 0.28 + i * step
    const bh = Math.max(3, step * 0.22)
    items.push(
      <polygon
        key={`left-${i}`}
        className="glow"
        points={pts([
          [x - 0.6, y + d * 0.14, zz],
          [x - 0.6, y + d * 0.86, zz],
          [x - 0.6, y + d * 0.86, zz + bh],
          [x - 0.6, y + d * 0.14, zz + bh],
        ])}
        fill={color}
      />,
    )
  }
  return items
}

export const stone = {
  left: '#c5ced6',
  right: '#e7eef3',
  top: '#f8fafc',
}

export function Stage({ locked, celebrating, accent, label, children }) {
  return (
    <div
      className={`stage ${locked ? 'is-locked' : 'is-open'} ${celebrating ? 'is-celebrating' : ''}`}
      style={{ '--accent': accent }}
      role="img"
      aria-label={label}
    >
      <svg viewBox="70 36 280 250">
        <ellipse cx="210" cy="246" rx="112" ry="16" fill="rgba(32,33,36,0.10)" />
        <g className="float">{children}</g>
      </svg>
      {celebrating ? <span className="burst" /> : null}
    </div>
  )
}
