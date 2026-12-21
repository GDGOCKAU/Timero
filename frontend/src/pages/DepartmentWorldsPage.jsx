import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DEPARTMENTS } from '../data/config'
import CampusMap2D from '../components/campus2d/CampusMap2D'
import { WorldInfoPanel } from '../components/world/WorldInfoPanel'
import { useStudy } from '../state/StudyProvider'
import { useWorld } from '../state/WorldProvider'
import { formatDuration } from '../state/studyLogic'

export function DepartmentWorldsPage() {
  const world = useWorld()
  const study = useStudy()
  const [search, setSearch] = useSearchParams()
  const [mapSelection, setMapSelection] = useState(null)

  const rankings = world.departmentRankings
  const requestedDepartment = search.get('department')
  const department = rankings.find(row => row.id === requestedDepartment) ?? rankings.find(row => row.id === DEPARTMENTS[0].id)
  const selection = mapSelection?.departmentId === department.id ? mapSelection.item : null
  const currentDepartment = rankings.find(row => row.id === selection?.id)
  const panelSelection = selection?.kind === 'building' ? { ...selection, ...currentDepartment }
    : selection?.kind === 'devu' && currentDepartment ? { ...selection, hours: currentDepartment.hours }
      : selection

  useEffect(() => {
    if (requestedDepartment) document.getElementById('campus-main')?.scrollIntoView({ block: 'start' })
  }, [requestedDepartment])

  return (
    <main className="page">
      <header className="hero">
        <h1>Department Worlds</h1>
      </header>

      <section id="campus-main" className="department-campus-section" aria-labelledby="campus-title-main">
        <h2 id="campus-title-main">{department.name} World</h2>
        <label className="department-world-selector">Department
          <select value={department.id} onChange={event => {
            setMapSelection(null)
            setSearch({ department: event.target.value })
          }}>
            {DEPARTMENTS.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select>
        </label>
        <div className={selection ? 'world-split world-split-campus' : undefined}>
          <CampusMap2D departments={rankings} mode="department" viewedDepartmentId={department.id}
            celebratingIds={study.freshUnlocks} onSelect={item => setMapSelection({ departmentId: department.id, item })} />
          <WorldInfoPanel selection={panelSelection} onClose={() => setMapSelection(null)} mode="department"
            facilityHours={rankings.reduce((total, row) => total + row.hours, 0)} sceneryHours={department.hours} />
        </div>
      </section>

      <section className="card panel" style={{ marginTop: 14 }}>
        <h2 style={{ marginTop: 0 }}>Department ranking</h2>
        <div className="rank-list">
          {rankings.map((row, index) => (
            <Link
              key={row.id}
              className="rank-row dept-rank-row"
              to={`?department=${row.id}`}
              onClick={() => setMapSelection(null)}
            >
              <span className="rank-no">{index + 1}</span>
              <span className="dept-swatch" style={{ background: row.accent }} />
              <div className="rank-name-wrap">
                <div className="rank-name">{row.name}</div>
                <div className="rank-meta">
                  {row.participantCount} members · {row.floors} floors · Devu stage {row.devuStage + 1}
                </div>
              </div>
              <div className="rank-score">
                <strong>{formatDuration(row.minutes)}</strong>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
