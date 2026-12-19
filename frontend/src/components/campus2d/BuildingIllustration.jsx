import { useEffect, useId, useRef, useState } from 'react'
import { buildingDesign } from '../../data/buildingDesigns'
import { MAX_BUILDING_FLOORS } from '../../data/worldObjects'
import { hasReferenceBuilding, ReferenceBuildingArt } from './ReferenceBuildingArt'
import { GlassCampusBuilding, hasGlassCampusBuilding } from './GlassCampusBuilding'
import { IllustratedStoreBuilding, hasIllustratedStoreBuilding } from './IllustratedStoreBuildings'
import { BuildingCaption, CampusBuildingMaterials, CampusPlanter, RoofMount } from './CampusBuildingDetails'
import { StoneCampusStructure } from './StoneCampusStructure'
import { landmarkPlans, LandmarkRoof, LandmarkFront } from './LandmarkRoofs'
import './building-architecture.css'

const symbols = {
  code: 'M-4-6l-7 6 7 6m8-12 7 6-7 6M3-9l-6 18',
  camera: 'M-10-5h5l2-3h6l2 3h5V7h-20ZM4 1a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
  megaphone: 'M-10-3h6l10-5v15L-4 3h-6Zm4 6 2 6m13-13v7',
  heart: 'M0 8C-19-3-8-12 0-5 8-12 19-3 0 8Z',
  hourglass: 'M-8-9H8M-8 9H8M-6-9v4L6 5v4m0-18v4L-6 5v4',
  bulb: 'M-4 5v-3q-6-5-1-10 5-4 10 0 5 5-1 10v3ZM-4 9h8M0-3v8',
  tools: 'M-8 8 7-7m-6-2 1 5 5 1 3-4M-8-6l3-3 5 5-3 3ZM1 3l6 6 3-3-6-6',
  trophy: 'M-6-8H6V0q0 5-6 5t-6-5Zm0 1h-4v3q0 5 5 5m11-8h4v3q0 5-5 5M0 5v4m-5 0H5',
  people: 'M0-1a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 8V5a6 6 0 0 1 12 0v2Zm-5-1V4q0-3 4-4m14 0q4 1 4 4v2M-8-7a2.5 2.5 0 0 0 0 5m16-5a2.5 2.5 0 0 1 0 5',
  palette: 'M-1-8c11 0 15 12 5 15H1q-4 0-2-4 0-3-5-2-6 1-5-3 1-6 10-6ZM-6-3h.1M0-5h.1m5 3h.1',
  coffee: 'M-8-2h14v4q0 6-7 6t-7-6Zm14 0h3v3q0 3-3 3M-10 9H9M-4-5q-2-3 1-5m3 5q-2-3 1-5m3 5q-2-3 1-5',
  shirt: 'M-5-8q5 5 10 0l6 4-3 5-3-2v9H-5v-9l-3 2-3-5Z',
  cart: 'M-11-8h4l3 11H8l3-8H-6M-3 7h.1m8 0h.1M-2-2h9',
  book: 'M0-6q-6-4-10-2V7q5-2 10 2 5-4 10-2V-8Q5-10 0-6Zm0 0V9m-7-12 4 1m6 0 4-1',
  laptop: 'M-8-8H8V4H-8Zm0 12-4 4h24l-4-4Z',
  star: 'm0-10 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  sprout: 'M0 8V1Q-11 4-10-7 0-7 0 1 2-8 10-8 11 0 0 3',
  game: 'M-7-5H7q3 0 4 4l1 5q0 4-3 3L5 3H-5l-4 4q-3 1-3-3l1-5q1-4 4-4Zm0 3v5m-2-3h5m8-1h.1m3 3h.1',
  clock: 'M9 0A9 9 0 1 1-9 0 9 9 0 0 1 9 0ZM0-5v5l4 2',
}

export function BuildingSymbol({ type, color = '#fff9e8' }) {
  return <path d={symbols[type]} fill={type === 'heart' ? color : 'none'} stroke={color}
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
}

const range = count => Array.from({ length: count }, (_, i) => i)

function mixColors(base, tint, weight) {
  const channel = offset => {
    const first = Number.parseInt(base.slice(offset, offset + 2), 16)
    const second = Number.parseInt(tint.slice(offset, offset + 2), 16)
    return Math.round(first * (1 - weight) + second * weight).toString(16).padStart(2, '0')
  }
  return '#' + [1, 3, 5].map(channel).join('')
}

function PavilionRoof({ plan, w, color, palette }) {
  if (plan === 'tech' || plan === 'lounge') return <g>
    <path d={`M${-w} 7 5 13 ${w} 1v-7L5 6 ${-w} 0Z`} fill={palette.frame} />
    <path d={`M${-w} 0-20-23 ${w} -6 5 6Z`} fill={color} stroke="#f4eee1" strokeWidth="1.7" />
    <path d={`M${-w * .73} -1 -16 -17 ${w * .67} -7 4 2Z`} fill={plan === 'tech' ? '#41778c' : '#577c9c'} stroke="#a9d3df" strokeWidth="1" />
    <path d="M-21-8 15-2m-12-13-15 12m36-12-12 12" fill="none" stroke="#c5e7e8" strokeWidth=".85" />
  </g>
  if (plan === 'media') return <g>
    <path d={`M${-w} 3-31-19 4-28 33-21 ${w} -4 9 12Z`} fill={palette.frame} stroke="#f5ebdc" strokeWidth="1.8" />
    <path d={`M-31-19 4-28 33-21 14-12Z M${-w} 3-31-19 14-12 9 12Z`} fill={color} stroke="#fcc5b3" strokeWidth="1.15" />
    <path d="M-30-18-8-11-16 8m33-16 20-7" fill="none" stroke="#f8e3d7" strokeWidth="1.1" />
  </g>
  if (plan === 'pr' || plan === 'cm') return <g>
    <path d={`M${-w} 6v-6l48 12 ${w * .8} -8v6l${-w * .8} 8Z`} fill={palette.frame} />
    <path d={`M${-w} 0-31-18 17-24 ${w} -4 0 12Z`} fill={plan === 'cm' ? '#60925f' : color} stroke="#f8efda" strokeWidth="1.65" />
    {[-24, -10, 4, 18].map(x => <path key={x} d={`M${x} -19l14 5-24 21-12-3Z`}
      fill={plan === 'cm' ? '#96b871' : '#ffe699'} opacity=".84" />)}
    {plan === 'cm' && <path d="M11-13q4-10 8-4 6-6 9 1 3-6 8 0l-17 6Z" fill="#326849" />}
  </g>
  if (plan === 'storefront' || plan === 'cafe') return <g>
    <path d={`M${-w} 0-27-17 24-17 ${w} 0 0 13Z`} fill={color} stroke="#f9eedb" strokeWidth="2" />
    <path d={`M${-w} 0 0 13 ${w} 0v7L0 20l${-w}-13Z`} fill={palette.frame} />
    <path d="M-28-3 0 5 28-3M-20-6 0 0 20-6" fill="none" stroke="#f6ddc1" strokeWidth="1.2" />
  </g>
  return null
}

function RoofGallery({ design, stage, palette }) {
  const w = Math.min(57, design.width * .84)
  const dome = design.dome ?? (design.roof === 'stars' ? '#6359a4' : design.roof === 'glass' || design.roof === 'wellness' ? '#62b89f' : '#288dcc')
  const roof = design.roof
  const pavilion = ['tech', 'media', 'lounge', 'pr', 'cm', 'storefront'].includes(design.plan) || roof === 'cafe'
  const arches = ['barrel', 'solar-barrel', 'garden-barrel', 'cafe', 'storefront', 'sport']
  const glassDome = ['dome', 'flag-dome', 'stars', 'wellness', 'crown']
  return <g transform="translate(0 -12)">
    {pavilion && <PavilionRoof plan={design.plan} w={w} color={design.color} palette={palette} />}
    {glassDome.includes(roof) && <g transform={roof === 'wellness' ? 'translate(-12 1) scale(.8)' : undefined}>
      <path d={`M${-w} 0Q${-w * .86} -41 0 -38Q${w * .86} -41 ${w} 0Z`} fill={roof === 'crown' ? '#78559b' : dome} stroke={design.trim} strokeWidth={roof === 'crown' ? 3.5 : 2.2} />
      <path d={`M${-w * .55} -1Q${-w * .4} -34 0 -37Q${w * .4} -34 ${w * .55} -1M0-36V-1M${-w * .85} -14Q0 -27 ${w * .85} -14`} fill="none" stroke="#d8f0ff" strokeWidth="1.3" opacity=".8" />
      {roof === 'stars' && <path d="M-25-16h6m-3-3v6m37-10h7m-3.5-3.5v7m17 11h5" stroke="#eae2ff" strokeWidth="1.4" />}
      <path d={`M${-w} 0Q0 9 ${w} 0v3Q0 13 ${-w} 3Z`} fill={palette.stone} stroke="#9c795d" strokeWidth="1" />
      <path d={`M${-w + 1} .4Q0 8.5 ${w - 1} .4`} fill="none" stroke="#fff1d5" strokeWidth=".85" />
      {roof === 'crown' && <g>
        <ellipse cy="-38" rx="7" ry="2.25" fill="#be8d45" stroke="#ffe3a1" strokeWidth=".8" />
        <circle cy="-42" r="5" fill="#ffcc61" stroke="#fff0ae" />
      </g>}
    </g>}
    {!pavilion && arches.includes(roof) && <g>
      <path d={`M${-w} 2Q${-w * .85} -27 ${-w * .25} -24H${w * .4}Q${w * .9} -22 ${w} -3L${w * .7} 6H${-w}Z`}
        fill={palette.wall} stroke={design.trim} strokeWidth="2.5" />
      {roof === 'barrel' && <>
        <path d={`M${-w + 2} 1Q${-w * .83} -25 ${-w * .25} -23H${w * .38}Q${w * .89} -21 ${w - 2} -3L${w * .69} 3H${-w + 2}Z`}
          fill={design.color} opacity=".55" />
        <path d={`M${-w * .57} 4Q${-w * .52} -16 ${-w * .1} -23M${w * .25} 4Q${w * .28} -13 ${w * .5} -21`}
          fill="none" stroke={design.trim} strokeWidth="1.2" opacity=".85" />
        <path d={`M${-w} 2H${w * .7}L${w} -3v3L${w * .7} 7H${-w}Z`} fill={palette.stone} stroke="#a77c69" strokeWidth=".9" />
      </>}
    </g>}
    {!pavilion && ['garden','garden-barrel','wellness'].includes(roof) && <g>
      {roof === 'wellness' ? <>
        <path d="M16 1 28-9 48-7 43 4v3H18Z" fill={palette.stone} stroke="#a77c60" strokeWidth="1" />
        <CampusPlanter x={25} y={2} scale={.54} />
        <CampusPlanter x={38} y={-1} scale={.58} flowers />
      </> : <>
        <path d={`M${-w + 4} 3l12-8h${w * 1.5}l-12 9v3h${-w * 1.5}Z`}
          fill={palette.stone} stroke="#b18663" strokeWidth="1" />
        <path d={`M${-w + 6} 3v-16h${w * 1.5 - 4}V3M${-w + 6} -13l12-8h${w * 1.5 - 4}l-12 8Z`}
          fill="none" stroke="#ac734c" strokeWidth="2.4" strokeLinejoin="round" />
        {range(5).map(i => <g key={i} transform={`translate(${-w + 10 + i * w * .32} -13)`}>
          <path d="M0 0l10-7" stroke="#d5a06c" strokeWidth="1.2" />
          <circle cx="2" cy="-2" r={3.6 + i % 2} fill={i % 2 ? '#74a64e' : '#538552'} />
        </g>)}
      </>}
    </g>}
    {!pavilion && ['solar','solar-barrel','terrace','glass','industrial'].includes(roof) && <g>
      <path d={roof === 'glass' ? `M${-w} 4 0-27 ${w} 4 0 13Z` : `M${-w} 0 ${-w * .38} -21 ${w} -15 ${w * .52} 5Z`} fill={roof === 'glass' ? '#83d8c0' : '#327da9'} stroke={design.trim} strokeWidth="2" />
      <path d={`M${-w * .53} -11 ${w * .78} -5M${-w * .46} 3 0 -19M0 8 ${w * .44} -17`} fill="none" stroke="#abdcf0" strokeWidth="1" />
      {roof === 'industrial' && <g transform="translate(31 -8)">
        <RoofMount width={14} stone={palette.stone} />
        <path d="M-9 1v-24H1V1M4 1v-17h8V1" fill="#efa54c" stroke={design.trim} strokeWidth="1.7" />
        <path d="M-1-22v21m10-14v14" stroke="#9e6038" strokeWidth="1.2" />
        <path d="M-10-23H2M3-16h10" stroke="#ffe4a5" strokeWidth="2" strokeLinecap="round" />
      </g>}
      {roof === 'solar' && <path d="M-40-8v-18l15-7 21 4v16Z" fill="#81cbea" stroke={design.trim} strokeWidth="2" />}
    </g>}
    {roof === 'wave' && <g>
      <path d={`M${-w + 4} 8H${w - 2}l-8 5h${-w * 1.8}Z`} fill={palette.stone} stroke="#b38370" strokeWidth="1" />
      <path d={`M16-15V9m${w - 25}-28v26`} stroke="#ba746f" strokeWidth="3.5" />
      <path d={`M${-w} 5Q-6 0 12-22 29-38 ${w} -28v9Q27-27 14-13-8 14 ${-w} 11Z`}
        fill="#ef8cb3" stroke={design.trim} strokeWidth="2" />
      <path d={`M${-w + 3} 8Q-6 5 13-17 30-33 ${w - 3} -24`} fill="none" stroke="#bb5b86" strokeWidth="1" />
    </g>}
    {!pavilion && ['pediment','spire','flags'].includes(roof) && <path d={`M${-w} 2 0 ${roof === 'spire' ? -46 : -22} ${w} 2 0 12Z`} fill={palette.wall} stroke={design.trim} strokeWidth="2.5" />}
    {roof === 'arena' && <g>
      <ellipse cy="3" rx={w} ry="16" fill={palette.stone} stroke="#9d7664" strokeWidth="1.1" />
      <ellipse cy="-1" rx={w} ry="16" fill="#bf9fdb" stroke={design.trim} strokeWidth="2.5" />
      <ellipse cy="-1" rx={w * .86} ry="11.5" fill="#8b72b5" stroke="#dcc3ed" strokeWidth="1.25" />
      <ellipse cy="-3" rx={w * .75} ry="8" fill="#3b4e67" stroke="#f4cb85" strokeWidth="1.6" />
    </g>}
    {['flag-dome','flags','arena'].includes(roof) && [-w * .79, w * .79].map(x => <g key={x} transform={`translate(${x} 0)`}>
      <ellipse cy="1" rx="3.8" ry="1.55" fill={palette.stone} stroke="#94694d" strokeWidth=".7" />
      <path d="M0 0v-24l13 3-13 5" fill="#ffcf63" stroke="#7d5b3c" strokeWidth=".9" />
    </g>)}
    {design.dish && <g transform={`translate(${w * .74} -21) rotate(-26)`}><path d="M0 0v17m-7 0H7" stroke="#665c71" strokeWidth="2" /><ellipse rx="11" ry="6" fill="#e7dee8" stroke="#9589a3" /><path d="M0 0l7-7" stroke="#514968" strokeWidth="1.4" /></g>}
    {roof === 'stars' && <g transform="translate(-20 -27) rotate(25)"><rect x="-19" y="-5" width="30" height="10" rx="3" fill="#e6a348" stroke="#7b5860" /><ellipse cx="-18" rx="4" ry="6" fill="#7ebce2" stroke="#fff1be" /></g>}
    {roof === 'sport' && <g transform="translate(25 -25)"><circle r="12" fill="#e88635" stroke="#934932" /><path d="M-12 0h24M0-12v24m-8-21q12 9 0 18m16-18q-12 9 0 18" stroke="#934932" fill="none" /></g>}
    {stage >= 4 && <path d={`M${-w} 4q${w} 10 ${w * 2} 0`} fill="none" stroke="#ffe18e" strokeWidth="1.4" strokeDasharray="2 3" />}
  </g>
}

export function BuildingIllustration({ type, floors = 1, label, animateChanges = true, celebrating = false }) {
  const design = buildingDesign(type)
  const materialId = useId()
  const level = Math.max(1, Math.min(MAX_BUILDING_FLOORS, Math.floor(floors)))
  const lastLevel = useRef(level)
  const [builtFrom, setBuiltFrom] = useState(null)
  useEffect(() => {
    const previous = lastLevel.current
    lastLevel.current = level
    if (!animateChanges || previous >= level) {
      setBuiltFrom(null)
      return
    }
    setBuiltFrom(previous)
    const timer = setTimeout(() => setBuiltFrom(null), 950)
    return () => clearTimeout(timer)
  }, [level, animateChanges])
  if (!design) return null
  const rise = builtFrom != null && builtFrom < level ? level - builtFrom : 0
  const nameplate = label && <BuildingCaption label={label} maxed={level === MAX_BUILDING_FLOORS} offset={16} />
  if (hasIllustratedStoreBuilding(type)) return <IllustratedStoreBuilding type={type} level={level} rise={rise} celebrating={celebrating}
    symbol={<BuildingSymbol type={design.symbol} />}>{nameplate}</IllustratedStoreBuilding>
  if (hasGlassCampusBuilding(type)) return <GlassCampusBuilding type={type} level={level} rise={rise} celebrating={celebrating}
    symbol={<BuildingSymbol type={design.symbol} />}>{nameplate}</GlassCampusBuilding>
  if (hasReferenceBuilding(type)) return <ReferenceBuildingArt type={type} design={design} level={level}
    label={label} rise={rise} celebrating={celebrating} />

  const stage = level === MAX_BUILDING_FLOORS ? 6 : Math.ceil(level / 2)
  const palette = {
    wall: mixColors(design.color, '#f5eddd', .76),
    frame: mixColors(design.color, '#26363f', .72),
    glass: `url(#${materialId}-window)`,
    coolGlass: `url(#${materialId}-cool-window)`,
    stone: `url(#${materialId}-stone)`,
  }
  const plan = landmarkPlans[type]
  if (plan) palette.glass = `url(#${materialId}-amber)`
  const roof = plan ? <LandmarkRoof plan={plan} palette={palette} design={design} id={materialId}
    symbol={<BuildingSymbol type={design.symbol} color={design.symbol === 'trophy' ? '#ffda51' : undefined} />} /> : <>
    <RoofGallery design={design} stage={stage} palette={palette} />
    <g transform="translate(0 -10)">
      <RoofMount width={18.5} y={5} stone={palette.stone} />
      <path d="M-15 7v-13q0-12 15-12t15 12V7Z" fill={design.color} stroke="#9f7159" strokeWidth="3.65" />
      <path d="M-15 7v-13q0-12 15-12t15 12V7Z" fill="none" stroke={design.trim} strokeWidth="2.7" />
      <path d="M-12-5q0-10 12-10t12 10" fill="none" stroke="#fff4d8" strokeWidth="1.1" opacity=".66" />
      <g transform="translate(0 -4) scale(.8)"><BuildingSymbol type={design.symbol} /></g>
    </g>
  </>
  return <>
    <CampusBuildingMaterials id={materialId} />
    <StoneCampusStructure type={type} plan={plan} width={plan?.front.at(-1)[0] ?? design.width * .8} height={plan?.height ?? 31} depth={design.depth / 39}
      level={level} rise={rise} celebrating={celebrating} palette={palette}
      accent={design.color} awning={design.awning} roof={roof}>
      {plan && <LandmarkFront plan={plan}/>}
      {design.seating && <g transform={`translate(${-design.width * .48} 13)`}>
        <path d="M0-1v9m-8 1v5m16-5v5" stroke="#754e42" strokeWidth="1.5" />
        <ellipse cy="-2" rx="8" ry="3" fill="#d5a06e" stroke="#8c624a" />
        <path d="M-11 8h5m12 0h5" stroke="#c28e5c" strokeWidth="2" />
      </g>}
      {nameplate}
    </StoneCampusStructure>
  </>
}
