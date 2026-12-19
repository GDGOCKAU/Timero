import { CATALOG, isWorldObject } from '../data/worldObjects'
import { useStudy } from '../state/StudyProvider'
import { useWorld } from '../state/WorldProvider'
import { PlacedItem2D } from '../components/campus2d/CampusDecorations2D'
import { hasIllustratedStoreBuilding } from '../components/campus2d/IllustratedStoreBuildings'
import { hasReferenceBuilding } from '../components/campus2d/ReferenceBuildingArt'
import { landmarkPlans } from '../components/campus2d/LandmarkRoofs'

const storeItems = CATALOG.filter(item => item.category !== 'Avatars' && item.category !== 'Character accessories')
const categories = [...new Set(storeItems.map(item => item.category))]
const recreationPreviewBoxes = {
  garden: '-49 -36 98 68',
  path: '-64 -43 128 85',
  fountain: '-54 -56 108 92',
  playground: '-61 -40 122 94',
  gazebo: '-62 -76 132 112',
  pond: '-61 -35 122 74',
  picnic: '-61 -59 122 88',
}

function previewBox(item) {
  if (item.mesh === 'tower' || item.mesh === 'focus-tower') return '-90 -93 180 130'
  if (['landmark', 'house', 'community', 'innovation'].includes(item.mesh) || landmarkPlans[item.mesh]) return '-78 -77 156 112'
  if (hasIllustratedStoreBuilding(item.mesh)) return '-88 -92 176 126'
  if (item.category === 'Buildings') {
    return hasReferenceBuilding(item.mesh) ? '-95 -106 190 136' : '-70 -74 140 100'
  }
  return recreationPreviewBoxes[item.mesh] ?? '-95 -95 190 125'
}

function StoreItemArt({ item }) {
  if (isWorldObject(item.id)) return <PlacedItem2D x={0} y={0} type={item.mesh} />
  return <g transform="translate(0 -24)">
    <path d="m-14 9-12 32 24-9 3-20m13-3 12 32-24-9-3-20" fill="#4285F4" />
    <circle r="24" fill="#ffcf5c" stroke="#d79532" strokeWidth="4" />
    <path d="m0 -16 5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z" fill="#fff1b9" />
  </g>
}

export function StorePage() {
  const world = useWorld()
  const study = useStudy()
  return <main className="page">
    <header className="hero"><h1>GDG Shop</h1><p className="lede"><strong>{world.balance}</strong> study points available.</p></header>
    {categories.map(category => <section key={category} className="card panel store-section">
      <h2>{category}</h2><div className="store-grid">{storeItems.filter(item => item.category === category).map(item => {
        const owned = world.owns(item)
        const unlocked = study.stats.totalMinutes >= item.hoursRequired * 60
        const equipment = !isWorldObject(item.id)
        const equipped = equipment && world.isEquipped(item)
        return <article className="store-card" key={item.id}>
          <svg className="store-art" viewBox={previewBox(item)} aria-hidden="true">
            <StoreItemArt item={item} />
          </svg>
          <strong>{item.name}</strong><p>{item.description}</p>
          <p>{item.hoursRequired} h required · {item.price} study points</p>
          {owned && equipment
            ? <button type="button" className="btn btn-secondary study-store-equip" aria-pressed={equipped}
              aria-label={`Equip ${item.name}`} title={equipped ? 'Click to unequip' : undefined}
              onClick={() => world.equip(item.id)}>{equipped ? 'Equipped' : 'Equip'}</button>
            : owned || !unlocked || world.balance < item.price
              ? <span className="study-store-status">{owned ? 'Owned' : !unlocked ? 'Locked' : 'Need more points'}</span>
              : <button type="button" className="btn btn-primary" onClick={() => world.purchase(item.id)}>{item.price ? 'Purchase' : 'Claim'}</button>}
        </article>
      })}</div>
    </section>)}
  </main>
}
