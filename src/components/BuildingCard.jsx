import { formatDuration } from '../state/studyLogic'
import { DepartmentBuilding } from './buildings/DepartmentBuilding'
import { ProgressBar } from './ProgressBar'

export function BuildingCard({ building, celebrating, compact = false }) {
  return (
    <article className="card building-card" style={{ background: compact ? building.wash : 'white' }}>
      <div className="building-art-wrap" style={{ background: `linear-gradient(180deg, ${building.wash}, ${building.soft})` }}>
        <DepartmentBuilding id={building.id} locked={!building.unlocked} celebrating={celebrating} />
      </div>
      <div className="meta">
        <div className="meta-top">
          <h3>{building.name}</h3>
          <span className={`badge ${building.unlocked ? 'open' : ''} ${celebrating ? 'fresh' : ''}`}>
            {celebrating ? 'Just unlocked' : building.unlocked ? 'Unlocked' : 'Locked'}
          </span>
        </div>
        <p className="sub">
          {building.colorName} · {building.cue}
        </p>
        <ProgressBar ratio={building.ratio} color={building.accent} />
        <div className="hours-line">
          <span>
            {formatDuration(building.currentMinutes)} / {formatDuration(building.targetMinutes)}
          </span>
          <span>{Math.round(building.ratio * 100)}%</span>
        </div>
      </div>
    </article>
  )
}
