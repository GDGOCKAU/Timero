import { buildingDesign } from '../../data/buildingDesigns'
import { BuildingIllustration } from './BuildingIllustration'

export function CampusStructure2D({ type, x, y, floors = 1, scale = 1, onClick, showName = true }) {
  const design = buildingDesign(type)
  if (!design) return null
  return <g className={`campus-structure ${type}-2d`} transform={`translate(${x} ${y}) scale(${scale})`}
    onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} aria-label={design.name}
    onKeyDown={onClick ? event => {
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); onClick() }
    } : undefined}>
    <BuildingIllustration type={type} floors={floors} label={showName ? design.name : undefined} />
  </g>
}
