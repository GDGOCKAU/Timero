import { ProgressBar } from '../ProgressBar'
import { formatDuration } from '../../state/studyLogic'

export function BuildingDetailPanel({ building, celebrating, onClose }) {
  if (!building) return null

  return (
    <div className="dialog-scrim" role="presentation" onClick={onClose}>
      <div
        className="dialog building-dialog"
        role="dialog"
        aria-labelledby="building-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="building-dialog-head">
          <div>
            <span className="campus-chip" style={{ background: building.accent }}>
              {building.colorName}
            </span>
            <h2 id="building-dialog-title">{building.name}</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="lede" style={{ marginTop: 0 }}>
          {building.blurb}
        </p>
        <p className="sub" style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: 13 }}>
          {building.cue}
        </p>
        <span className={`badge ${building.unlocked ? 'open' : ''} ${celebrating ? 'fresh' : ''}`}>
          {celebrating ? 'Just unlocked!' : building.unlocked ? 'Unlocked' : 'Locked'}
        </span>
        <div className="hours-line" style={{ marginTop: 14 }}>
          <span>Community progress (shared)</span>
        </div>
        <ProgressBar ratio={building.ratio} color={building.accent} />
        <div className="hours-line">
          <span>
            {formatDuration(building.currentMinutes)} of {formatDuration(building.targetMinutes)} required
          </span>
          <span>{Math.round(building.ratio * 100)}%</span>
        </div>
        <p className="notice" style={{ marginTop: 12 }}>
          All members contribute to the same total. Only completed study sessions count toward this building.
        </p>
        <div className="row-actions" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}