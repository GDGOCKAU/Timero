import { BuildingIllustration, BuildingSymbol } from './BuildingIllustration'
import { buildingDesign } from '../../data/buildingDesigns'
import { CAMPUS_BUILDING_SCALE } from './campus2dLayout'

export function DepartmentIcon({ type }) {
  return <BuildingSymbol type={type} color="#fff" />
}

export function DepartmentBuilding2D({ x, y, departmentId, floors, celebrating, locked, onClick, label, scale = CAMPUS_BUILDING_SCALE }) {
  if (!buildingDesign(departmentId)) return null
  return <g transform={`translate(${x} ${y}) scale(${scale})`}
    className={`world-building building-2d ${locked ? 'is-locked' : 'is-unlocked'}`}
    onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}
    aria-label={label + ' building'}
    onKeyDown={onClick ? event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick() }
    } : undefined}>
    <BuildingIllustration type={departmentId} label={label} floors={floors} celebrating={celebrating} />
  </g>
}
