import { useMemo } from 'react'
import '../GDGWorldMap.css'
import '../campus2d/campus2d.css'
import { WorldCanvas } from '../world/WorldCanvas'
import { CampusMap3DScene } from './CampusMap3DScene'
import { DEPARTMENTS as DEPT_CONFIG } from '../../data/config'
import { FLOOR_HOURS } from '../../data/worldObjects'
import { buildingFloorsFromHours } from '../../state/worldLogic'

function formatHours(hours) {
  const rounded = Math.round(hours * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

export function CampusMap3D({
  departments = [],
  placements = [],
  celebratingIds = [],
  onSelect,
  onShopClick,
  showLabels = true,
  interactive = true,
  unlockMode = 'department',
}) {
  const deptCards = useMemo(() => {
    const byId = Object.fromEntries(departments.map((d) => [d.id, d]))
    return DEPT_CONFIG.map((dept) => ({
      ...dept,
      hours: byId[dept.id]?.hours ?? 0,
      floors: byId[dept.id]?.floors ?? buildingFloorsFromHours(byId[dept.id]?.hours ?? 0),
      locked: unlockMode === 'department' && (byId[dept.id]?.hours ?? 0) < dept.targetHours,
    }))
  }, [departments, unlockMode])

  return (
    <section className="gdg-world-map-section campus-map-3d">
      <div className="gdg-world-map-frame world-canvas-lg campus-3d-frame">
        <WorldCanvas className="campus-3d-canvas">
          <CampusMap3DScene
            departments={departments}
            placements={placements}
            celebratingIds={celebratingIds}
            onSelect={onSelect}
            onShopClick={onShopClick}
            interactive={interactive}
            unlockMode={unlockMode}
          />
        </WorldCanvas>

        {showLabels ? (
          <div className="gdg-world-map-labels">
            {deptCards.map((dept) => {
              const floorProgress = (dept.hours % FLOOR_HOURS) / FLOOR_HOURS
              const percent = Math.round((floorProgress || 0) * 100)
              return (
                <button
                  type="button"
                  className={`gdg-map-label gdg-map-label-${dept.id}`}
                  key={dept.id}
                  onClick={() => onSelect?.({ kind: 'building', ...dept })}
                  style={{ '--department': dept.locked ? '#b0b3b8' : dept.accent }}
                >
                  <span className="gdg-map-label-top">
                    <strong>{dept.name}</strong>
                    <i>{dept.floors} floors</i>
                  </span>
                  <span className="gdg-map-progress">
                    <span style={{ width: `${percent}%` }} />
                  </span>
                  <span className="gdg-map-label-bottom">
                    {formatHours(dept.hours)}h · {dept.locked ? 'locked' : 'unlocked'} · {percent}%
                  </span>
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
    </section>
  )
}

export default CampusMap3D