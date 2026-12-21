import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import CampusMap2D from '../components/campus2d/CampusMap2D'
import { findPlacementPlot, PLOTS } from '../components/campus2d/campus2dLayout'
import { MemberAvatar } from '../components/MemberAvatar'
import { WorldInfoPanel } from '../components/world/WorldInfoPanel'
import { departmentById } from '../data/config'
import { objectById } from '../data/worldObjects'
import { useAuth } from '../state/AuthProvider'
import { useWorld } from '../state/WorldProvider'
import { formatStudyTime } from '../state/studyLogic'
import { achievements } from '../state/worldLogic'

export function PersonalWorldPage() {
  const { profile, members } = useAuth()
  const { memberId } = useParams()
  if (!memberId) return <PersonalCampus key={profile.userId} />
  if (memberId === profile.userId) return <Navigate to="/study/personal-world" replace />
  const member = members.find(student => student.id === memberId)
  return member ? <VisitedCampus key={memberId} member={member} /> :
    <main className="page"><h1>World unavailable</h1><Link className="btn btn-secondary" to="/study/personal-world">Back to My World</Link></main>
}

function PersonalCampus() {
  const world = useWorld()
  const { profile } = useAuth()
  const [selected, setSelected] = useState(null)
  const { departments, homeDept, totalHours, studyProgress } = world.personalCampus
  const selection = selected?.kind === 'building' ? { ...selected, ...departments.find(d => d.id === selected.id) } : selected
  const title = objectById(profile.titleId)?.name
  const placeFromInventory = selection?.structureType === 'shop' && world.inventory.length > 0
  return <main className="page">
    <header className="hero"><h1>Personal World</h1>
      <p className="lede">Level {studyProgress.level} · {formatStudyTime(studyProgress.totalMinutes)} studied · {world.balance} spendable points</p>
      <p>{[title, ...achievements(totalHours * 60)].filter(Boolean).join(' · ')}</p>
    </header>
    <div className={selection ? 'world-split world-split-campus' : undefined}>
      <CampusMap2D departments={departments} homeDept={homeDept} personalHours={totalHours} placements={world.placements}
        mode="personal" onSelect={setSelected} />
      <WorldInfoPanel selection={selection} onClose={() => setSelected(null)} mode="personal" facilityHours={totalHours}
        actions={selection?.placed ? <PlacementForm key={selection.id} moving={selection.id} />
          : placeFromInventory ? <PlacementForm key="inventory" /> : undefined} />
    </div>
  </main>
}

function PlacementForm({ moving }) {
  const world = useWorld()
  const [item, setItem] = useState('')
  const [plotId, setPlotId] = useState('')
  const occupied = new Set(world.placements.map(placement => findPlacementPlot(placement)?.id))
  const plots = PLOTS.filter(plot => !occupied.has(plot.id))
  if (!plots.length) return <p className="notice">All campus plots are occupied.</p>

  function submit(event) {
    event.preventDefault()
    if (moving) world.moveObject(moving, plotId)
    else world.placeObject(item, plotId)
    setItem('')
    setPlotId('')
  }

  return <form className="study-world-action" onSubmit={submit}>
    {!moving && <label className="field"><span>Inventory item</span>
      <select value={item} onChange={event => setItem(event.target.value)} required>
        <option value="">Choose an item</option>
        {world.inventory.map(id => <option value={id} key={id}>{objectById(id)?.name ?? id}</option>)}
      </select>
    </label>}
    <label className="field"><span>{moving ? 'Move to' : 'Campus plot'}</span>
      <select value={plotId} onChange={event => setPlotId(event.target.value)} disabled={!moving && !item} required>
        <option value="">Choose an open plot</option>
        {plots.map(plot => <option value={plot.id} key={plot.id}>{plot.name}</option>)}
      </select>
    </label>
    <button className="btn btn-primary" disabled={!plotId || (!moving && !item)}>{moving ? 'Move object' : 'Place object'}</button>
  </form>
}

function VisitedCampus({ member }) {
  const world = useWorld()
  const { loadWorld } = world
  const [selection, setSelection] = useState(null)
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus() }, [])
  useEffect(() => {
    const controller = new AbortController()
    loadWorld(member.id, controller.signal)
    return () => controller.abort()
  }, [member.id, loadWorld])

  if (world.worldUnavailable(member.id)) return <main className="page"><h1>World unavailable</h1>
    <Link className="btn btn-secondary" to="/study/personal-world">Back to My World</Link></main>
  const { departments, homeDept, totalHours, studyProgress } = world.personalCampusFor(member.id)
  const title = objectById(member.titleId)?.name
  const items = world.ownedItemsFor(member.id)
  return <main className="page">
    <header className="hero study-visit-summary">
      <MemberAvatar member={member} />
      <div className="study-visit-copy">
        <h1 ref={heading} tabIndex={-1}>{member.name}’s world</h1>
        <p className="lede">{departmentById(homeDept)?.name} · Level {studyProgress.level} · {formatStudyTime(studyProgress.totalMinutes)} studied · Read-only</p>
        {title && <p>{title}</p>}
      </div>
      <Link className="btn btn-secondary" to="/study/personal-world">Back to My World</Link>
    </header>
    <div className={selection ? 'world-split world-split-campus' : undefined}>
      <CampusMap2D departments={departments} homeDept={homeDept} personalHours={totalHours} placements={world.placementsFor(member.id)}
        mode="personal" onSelect={setSelection} />
      <WorldInfoPanel selection={selection} onClose={() => setSelection(null)} mode="personal" facilityHours={totalHours} />
    </div>
    {items.length > 0 && <details className="card panel store-section study-visit-items">
      <summary>Owned items ({items.length})</summary>
      <ul>{items.map(item => <li key={item.id}>{item.name}</li>)}</ul>
    </details>}
  </main>
}
