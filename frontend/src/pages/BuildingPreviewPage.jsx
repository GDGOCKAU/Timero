import { useState } from 'react'
import { BuildingIllustration } from '../components/campus2d/BuildingIllustration'
import { hasGlassCampusBuilding } from '../components/campus2d/GlassCampusBuilding'
import { hasIllustratedStoreBuilding } from '../components/campus2d/IllustratedStoreBuildings'
import { hasReferenceBuilding } from '../components/campus2d/ReferenceBuildingArt'
import { buildingDesign, BUILDING_DESIGNS } from '../data/buildingDesigns'
import { FLOOR_HOURS, MAX_BUILDING_FLOORS } from '../data/worldObjects'

const buildingTypes = Object.keys(BUILDING_DESIGNS)

export default function BuildingPreviewPage() {
  const [type, setType] = useState(buildingTypes[0])
  const [floors, setFloors] = useState(1)
  const design = buildingDesign(type)
  return <main className="page">
    <header className="hero"><h1>Building Preview</h1><p className="lede">Development only. Inspect buildings without affecting study progress.</p></header>
    <section className="card panel">
      <label className="field"><span>Building</span>
        <select value={type} onChange={event => setType(event.target.value)}>
          {buildingTypes.map(id => <option key={id} value={id}>{buildingDesign(id).name}</option>)}
        </select>
      </label>
      <label className="field"><span>Floor</span>
        <select value={floors} onChange={event => setFloors(Number(event.target.value))}>
          {Array.from({ length: MAX_BUILDING_FLOORS }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
        </select>
      </label>
      <svg className="building-preview-map" viewBox={hasGlassCampusBuilding(type) ? '-94 -224 188 280'
        : hasIllustratedStoreBuilding(type) || hasReferenceBuilding(type) ? '-109 -268 218 316' : '-109 -204 218 260'}
        role="img" aria-label={`${design.name}, ${floors} floors`}>
        <BuildingIllustration key={type} type={type} floors={floors} label={design.name}/>
      </svg>
      <p>{design.description} · {(floors - 1) * FLOOR_HOURS} construction hours{floors === MAX_BUILDING_FLOORS ? ' · MAX LEVEL' : ''}</p>
    </section>
  </main>
}
