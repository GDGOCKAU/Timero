export function ProgressBar({ ratio, color }) {
  const width = `${Math.max(0, Math.min(100, ratio * 100))}%`
  return (
    <div className="progress" aria-hidden="true">
      <span style={{ width, '--bar': color }} />
    </div>
  )
}
