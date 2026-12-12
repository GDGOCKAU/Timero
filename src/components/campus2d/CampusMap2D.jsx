import { memo, useId, useMemo, useState } from 'react'
import '../GDGWorldMap.css'
import './campus2d.css'
import { DEPARTMENTS as DEPT_CONFIG } from '../../data/config'
import { buildingDesign } from '../../data/buildingDesigns'
import { objectById } from '../../data/worldObjects'
import { scenerySelection, treeScenery } from '../../data/worldScenery'
import { constructionProgress, devuColorUnlock } from '../../state/worldLogic'
import {
  BENCHES, BUILDING_LAYOUT, BUSHES, CAMPUS_BUILDING_SCALE, CAMPUS_COLLECTION_LOTS, CAMPUS_GROUND, CAMPUS_VIEWBOX,
  DEPARTMENT_CAMPUS_BUILDING_SCALE, DEPARTMENT_CAMPUS_LIGHTS, DEPARTMENT_CAMPUS_POSITIONS, DEPARTMENT_DEVU_NEAR,
  PERSONAL_LIGHTS, PERSONAL_POSITIONS, PERSONAL_TREES, PERSONAL_GARDENS, PERSONAL_BUSHES, PERSONAL_LANDMARKS,
  GARDENS, LANDMARKS_2D, STRUCTURES_2D, TREES, placementToSvg,
} from './campus2dLayout'
import { DepartmentBuilding2D } from './DepartmentBuilding2D'
import { DevuCharacter2D } from './DevuCharacter2D'
import { Tree2D } from './Tree2D'
import { Bush2D, Garden2D } from './Garden2D'
import { CampusStructure2D } from './ShopBuilding2D'
import { Bench2D, Fountain2D, Streetlight2D, PlacedItem2D } from './CampusDecorations2D'
import { CampusPlatform2D, GdgCentralLandmark2D } from './CampusPlatform2D'
import { CampusClouds, CampusNature } from './CampusNature'
import { Gazebo2D, PondBridge2D, Playground2D } from './CampusLandmarks2D'

function formatHours(hours) {
  const rounded = Math.round(hours * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

export const CampusMap2D = memo(function CampusMap2D({
  departments: deptInput = [],
  placements = [],
  onSelect,
  showLabels = true,
  showHeading = false,
  celebratingIds = [],
  interactive = true,
  mode = 'department',
  headingTitle,
  headingCopy,
  homeDept,
  viewedDepartmentId,
  personalHours = 0,
}) {
  const [zoom, setZoom] = useState(1)
  const footprintId = useId()
  const sharedCampus = mode === 'department'
  const buildingScale = sharedCampus ? DEPARTMENT_CAMPUS_BUILDING_SCALE : CAMPUS_BUILDING_SCALE
  const facilities = sharedCampus ? [...STRUCTURES_2D, ...CAMPUS_COLLECTION_LOTS] : STRUCTURES_2D
  const scenery = sharedCampus ? LANDMARKS_2D : PERSONAL_LANDMARKS
  const trees = sharedCampus ? TREES : PERSONAL_TREES
  const gardens = sharedCampus ? GARDENS : PERSONAL_GARDENS
  const bushes = sharedCampus ? BUSHES : PERSONAL_BUSHES
  const maxZoom = sharedCampus ? 2.5 : 1.75

  const departments = useMemo(() => {
    const byId = Object.fromEntries(deptInput.map((r) => [r.id, r]))
    return DEPT_CONFIG.map((dept) => ({
      ...dept,
      ...BUILDING_LAYOUT[dept.id],
      hours: byId[dept.id]?.hours ?? 0,
      participantCount: byId[dept.id]?.participantCount ?? 0,
      locked: mode === 'personal' ? false : (byId[dept.id]?.hours ?? 0) < dept.targetHours,
    }))
  }, [deptInput, mode])

  const landmarks = departments.filter(dept => mode !== 'personal' || !homeDept || dept.id === homeDept)
    .map(dept => ({ ...dept, ...constructionProgress(dept.hours, mode === 'personal' ? 0 : dept.targetHours) }))
  const devus = mode === 'personal' ? landmarks : departments.filter(dept => dept.id === viewedDepartmentId)
  const facilityHours = mode === 'personal' ? personalHours : departments.reduce((total, dept) => total + dept.hours, 0)
  const pick = (payload) => onSelect?.(payload)
  const select = payload => interactive && onSelect ? () => pick(payload) : undefined
  const selectScenery = (type, id, details) => select(scenerySelection(type, id, details))
  const zoomControls = (
    <div className="gdg-world-zoom" role="group" aria-label="Map zoom">
      <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - .25))}>−</button>
      <span>{Math.round(zoom * 100)}%</span>
      <button type="button" aria-label="Zoom in" disabled={zoom >= maxZoom} onClick={() => setZoom(value => Math.min(maxZoom, value + .25))}>+</button>
    </div>
  )

  return (
    <section className="gdg-world-map-section campus-map-2d" data-mode={mode}>
      {showHeading ? (
        <div className="gdg-world-map-heading">
          <div>
            <span className="gdg-world-eyebrow">2D ISOMETRIC CAMPUS</span>
            <h2>{headingTitle ?? 'GDG campus map'}</h2>
            <p>{headingCopy ?? 'Illustrated buildings, Devu characters and interactive decorations.'}</p>
          </div>
          {zoomControls}
        </div>
      ) : <div className="campus-map-toolbar">{zoomControls}</div>}

      <div className="gdg-world-map-frame">
        <div className="campus-map-viewport" tabIndex={zoom > 1 ? 0 : undefined} aria-label={zoom > 1 ? 'Scrollable campus map' : undefined}>
          <div className="gdg-world-map-zoom" style={{ width: `${Math.round(zoom * 100)}%` }}>
            <svg className="gdg-world-map-svg" viewBox={CAMPUS_VIEWBOX} role="group" aria-label="GDG campus">
              {sharedCampus && <CampusClouds select={select} />}
              <CampusPlatform2D onLawnClick={selectScenery('lawn', 'lawn', { name: 'Campus lawns' })}
                onPathsClick={selectScenery('path', 'campus-paths', { name: 'Campus paths' })}
                onPlazaClick={selectScenery('plaza', 'plaza', { name: 'Campus plaza' })} />
              <defs><clipPath id={footprintId}><path d={CAMPUS_GROUND} /></clipPath></defs>
              <g clipPath={`url(#${footprintId})`}>
                {sharedCampus && <CampusNature select={select} />}
                <Fountain2D {...scenery.fountain} onClick={selectScenery('fountain', 'fountain-main', { name: 'Central fountain' })} />
                <PondBridge2D
                  x={scenery.pondBridge.x}
                  y={scenery.pondBridge.y}
                  onClick={selectScenery('pond', 'pond')}
                />
                <Playground2D
                  x={scenery.playground.x}
                  y={scenery.playground.y}
                  onClick={selectScenery('playground', 'playground', { name: 'Playground' })}
                />
                <Gazebo2D {...scenery.gazebo}
                  onClick={selectScenery('gazebo', 'gazebo')} />
                {BENCHES.map(([x, y], index) => (
                  <Bench2D key={x} x={x} y={y} onClick={selectScenery('bench', index ? 'bench-b' : 'bench-a')} />
                ))}
                {trees.map(({ id, ...tree }) => {
                  const target = treeScenery(tree, id ?? `tree-${tree.x}-${tree.y}`)
                  return <Tree2D key={target.id} {...tree} name={target.name} onClick={select(target)} />
                })}
                {gardens.map(({ id, x, y }, index) => (
                  <Garden2D key={x + '-' + y} x={x} y={y}
                    flowers={mode === 'personal' && index === 2 ? Math.min(9, 3 + Math.floor(personalHours)) : 9}
                    onClick={selectScenery('garden', id ?? `garden-${x}-${y}`)} />
                ))}
                {bushes.map(({ id, ...bush }) => (
                  <Bush2D key={bush.x + '-' + bush.y} {...bush} onClick={selectScenery('bush', id ?? `bush-${bush.x}-${bush.y}`)} />
                ))}
                {(sharedCampus ? DEPARTMENT_CAMPUS_LIGHTS : PERSONAL_LIGHTS).map(([x, y], index) => (
                  <Streetlight2D key={x} x={x} y={y} onClick={selectScenery('streetlight', `lamp-${index}`)} />
                ))}
                {facilities.map(s => (
                  <CampusStructure2D
                    key={s.id ?? s.type}
                    type={s.type}
                    x={s.x}
                    y={s.y}
                    scale={(s.scale ?? 1) * buildingScale}
                    {...(sharedCampus ? DEPARTMENT_CAMPUS_POSITIONS[s.type] : PERSONAL_POSITIONS[s.type])}
                    floors={constructionProgress(facilityHours).floors}
                    onClick={select({ kind: 'structure', id: s.id ?? s.type, structureType: s.type, unlockHours: 0 })}
                  />
                ))}


                {landmarks.map((dept) => {
                  return (
                    <DepartmentBuilding2D
                      key={dept.id}
                      x={dept.x}
                      y={dept.y}
                      scale={buildingScale}
                      {...(sharedCampus ? DEPARTMENT_CAMPUS_POSITIONS[dept.id] : PERSONAL_POSITIONS[dept.id])}
                      departmentId={dept.id}
                      label={dept.name}
                      floors={dept.floors}
                      locked={dept.locked}
                      celebrating={celebratingIds.includes(dept.id)}
                      onClick={interactive ? () => pick({ kind: 'building', ...dept }) : undefined}
                    />
                  )
                })}


                {placements.slice().sort((a, b) => a.z - b.z).map(item => {
                  const position = placementToSvg(item)
                  if (!position) return null
                  const catalogItem = objectById(item.itemId ?? item.type)
                  const design = buildingDesign(item.type)
                  const name = design?.name ?? catalogItem?.name ?? item.type
                  const unlockHours = catalogItem?.hoursRequired ?? 0
                  const floors = design ? constructionProgress(facilityHours, unlockHours, true).floors : 1
                  const open = select(design
                    ? { kind: 'structure', id: item.id, name, structureType: item.type, unlockHours, placed: true }
                    : scenerySelection(catalogItem?.id ?? item.type, item.id, { name: catalogItem?.name, placed: true }))
                  return <g transform={`translate(${position.x} ${position.y})`} key={item.id} onClick={open} role={open ? 'button' : undefined} aria-label={name} tabIndex={open ? 0 : undefined}
                    onKeyDown={open ? e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); open() } } : undefined}>
                    <g transform="scale(.82)">
                      <g className="placed-item-2d"><PlacedItem2D x={0} y={0} type={item.type} floors={floors}
                        showName={Boolean(design)} buildingScale={CAMPUS_BUILDING_SCALE} /></g>
                    </g>
                  </g>
                })}
                <GdgCentralLandmark2D onClick={selectScenery('statue', 'gdg-monument')} />
                {devus.map(dept => {
                  const hours = mode === 'personal' ? personalHours : dept.hours
                  return <DevuCharacter2D key={`devu-${dept.id}`} deptId={dept.id} name={dept.name}
                    {...(sharedCampus ? DEPARTMENT_DEVU_NEAR[dept.id] : {})}
                    unlocked={devuColorUnlock(hours, mode).unlocked} accent={dept.accent}
                    onClick={select({ kind: 'devu', id: dept.id, hours, name: `${dept.name} Devu` })} />
                })}
              </g>
            </svg>
          </div>
        </div>

        {showLabels ? (
          <div className="gdg-world-map-labels">
            {landmarks.map((dept) => {
              const percent = Math.round(dept.progress * 100)
              return (
                <button
                  type="button"
                  className={`gdg-map-label gdg-map-label-${dept.id}`}
                  key={dept.id}
                  onClick={interactive ? () => pick({ kind: 'building', ...dept }) : undefined}
                  style={{ '--department': dept.locked ? '#b0b3b8' : dept.accent }}
                >
                  <span className="gdg-map-label-top">
                    <strong>{dept.name}</strong>
                    <i>{dept.floors} {dept.floors === 1 ? 'floor' : 'floors'}</i>
                  </span>
                  <span className="gdg-map-progress">
                    <span style={{ width: `${percent}%` }} />
                  </span>
                  <span className="gdg-map-label-bottom">
                    {formatHours(dept.hours)} h · {dept.maxed ? 'MAX LEVEL' : `${dept.locked ? 'Unlock at ' + dept.targetHours + ' h' : 'Next floor'} · ${percent}%`}
                  </span>
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
      <div className="gdg-world-map-legend">
        {departments.map((dept) => (
          <span key={dept.id}>
            <i style={{ background: dept.locked ? '#b0b3b8' : dept.accent }} />
            {dept.name}
          </span>
        ))}
      </div>
    </section>
  )
})

export default CampusMap2D
