import { useId } from 'react'
import { CAMPUS_STORY_HEIGHT, CampusBuildingMaterials } from './CampusBuildingDetails'

const designs = {
  'design-studio': {
    color: '#d54175', shade: '#9e315a', light: '#ff9bb9', trim: '#ffded1', roof: 'studio',
    front: [[-57, -14], [-26, -6], [-18, -2], [20, 0], [54, -10]],
    rear: [[35, -24], [3, -33], [-23, -26], [-40, -28]],
    entry: { face: 2, x: 19, width: .9 },
    windows: [[[4, 24, 'studio']], [], [], [[5, 25, 'studio']]],
  },
  'devu-boutique': {
    color: '#8842a1', shade: '#5d3079', light: '#bb83cc', trim: '#f3decf', roof: 'boutique',
    front: [[-56, -15], [-25, -7], [-18, 0], [17, 1], [24, -5], [55, -14]],
    rear: [[29, -23], [-2, -31], [-32, -23]],
    entry: { face: 2, x: 17.5, width: .96 },
    windows: [[[4, 23, 'clothes']], [], [], [], [[4, 23, 'clothes']]],
  },
  'wellness-center': {
    color: '#40805b', shade: '#28533c', light: '#7da968', trim: '#f7e5be', roof: 'garden',
    front: [[-56, -15], [-50, -10], [-37, -5], [-18, 0], [16, 0], [32, -3], [47, -8], [56, -14]],
    rear: [[49, -18], [31, -26], [7, -31], [-17, -29], [-38, -24]],
    entry: { face: 3, x: 17, width: .92 },
    windows: [[], [[2, 8, 'curve']], [[2, 15, 'balance']], [], [[2, 15, 'curve']], [[2, 13, 'weights']], [[2, 8, 'curve']]],
  },
}

const groundHeight = 43

// The main planes follow the projected slopes of the Break Café and Study Lounge façade seams.
// Recesses, chamfers and glazing panels connect those planes along each visible perimeter.
function facadeSegments(front) {
  return front.slice(0, -1).map(([x, y], i) => {
    const [endX, endY] = front[i + 1]
    return { x, y, width: endX - x, slope: (endY - y) / (endX - x) }
  })
}

function softenedOutline(points, radius) {
  const towards = ([x, y], [endX, endY]) => {
    const length = Math.hypot(endX - x, endY - y)
    const t = Math.min(radius / length, .42)
    return `${x + (endX - x) * t} ${y + (endY - y) * t}`
  }
  const corners = points.map((vertex, i) => ({
    vertex,
    before: towards(vertex, points[(i + points.length - 1) % points.length]),
    after: towards(vertex, points[(i + 1) % points.length]),
  }))
  return `M${corners.at(-1).after}${corners.map(({ vertex, before, after }) => `L${before}Q${vertex.join(' ')} ${after}`).join('')}Z`
}

export function hasIllustratedStoreBuilding(type) {
  return Object.hasOwn(designs, type)
}

function Planting({ x, y, scale = 1, flower }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cy="1.5" rx="13" ry="4.6" fill="#4e613b" opacity=".38" />
    <path d="M-11 1q-6-4-2-8 2-2 5-2-2-6 4-7 4-5 8 0 7-1 8 6 5 2 4 8Q11 5-11 1Z" fill="#44693c" />
    <path d="M-11-3q-2-7 5-6-2-7 4-7 5-4 7 2 6-2 7 5 4 1 2 6-6 4-12 1-7 4-13-1Z" fill="#699143" />
    <path d="M-9-6q0-4 4-3m0-3q0-4 4-3m4 3q4-2 5 3m-7 4q4-4 8-2" fill="none" stroke="#9caf4e" strokeWidth="2.5" strokeLinecap="round" />
    {flower && <path d="M-8-4h.1m4-4h.1m4 3h.1m3-6h.1m5 4h.1" fill="none" stroke={flower} strokeWidth="2.8" strokeLinecap="round" />}
  </g>
}

function Lamp({ x, y, wall = false }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d={wall ? 'M0-8v3m-2 5h4' : 'M0 0v-7m-2 7h4'} stroke="#674e48" strokeWidth="1.3" strokeLinecap="round" />
    <path className="lamp-glow" d="M-1.8-6.5h3.6l-.6 3.1h-2.4Z" fill="#fff2a1" stroke="#b47746" strokeWidth=".65" />
    <path d="M-2.3-6.5 0-8l2.3 1.5Z" fill="#72544d" />
  </g>
}

function StudioEasel() {
  return <g transform="translate(-30 0)">
    <ellipse cy="1" rx="5.5" ry="1.8" fill="#775e47" opacity=".25" />
    <path d="M-4 1-1-10l5 11m-2-3 2-5" fill="none" stroke="#84543d" strokeWidth="1.2" strokeLinecap="round" />
    <path d="m-4-10 7 1.6v6.1l-7-1.5Z" fill="#fff2ce" stroke="#925842" strokeWidth=".75" />
    <path d="m-3-5 2.4-2.2L2-4.2" fill="none" stroke="#d54175" strokeWidth="1.1" />
    <circle cx="1.55" cy="-6.8" r=".85" fill="#e5a939" />
  </g>
}

function WindowDisplay({ variant }) {
  if (variant === 'studio') return <g>
    <path d="M-5 1l3-9 3 9m-6-10h7v7h-7Z" fill="none" stroke="#91544c" strokeWidth=".85" strokeLinejoin="round" />
    <path d="M-4-8h5v5h-5Z" fill="#f7e0a3" />
    <path d="M-4-4l1.5-2 1.2 1.2.9-1.1L1-4Z" fill="#a76a59" />
    <circle cx="-.3" cy="-7.1" r=".75" fill="#e67279" />
  </g>
  if (variant === 'clothes') return <path d="M-1-8.5q1-2 2.5 0L5-6.8l-1 3-1.6-.9v6.1h-5v-6.1l-1.8.9-.9-3Z"
    fill="#90328b" stroke="#fff0cb" strokeWidth=".6" />
  if (variant === 'balance') return <path d="M0-8h.1M0-5l-3 4-3 1m6-5 3 4 3 1M0-4v4l-5 3H5L0 0"
    fill="none" stroke="#bb8a50" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" />
  if (variant === 'weights') return <path d="M-5-5v6m2-7v8m6-8v8m2-7v6m-8-3h6"
    stroke="#b47c43" strokeWidth="1.6" strokeLinecap="round" />
  return null
}

function Window({ x, width, height, glass, variant, frame }) {
  const studio = variant === 'studio'
  const greenhouse = ['curve', 'balance', 'weights'].includes(variant)
  const aperture = greenhouse ? `M0 0V${4 - height}Q${width / 2} ${-height - 3.5} ${width} ${4 - height}V0Z`
    : studio ? `M0 0V${3 - height}l3-3h${width - 6}l3 3V0Z`
    : `M0 0v${5 - height}Q${width * .17} ${-height} ${width / 2} ${-height}T${width} ${5 - height}V0Z`
  const mullions = studio && width > 25 ? [width / 3, width * 2 / 3] : [width / 2]
  return <g transform={`translate(${x} 0)`}>
    <path d={aperture} fill="none" stroke="#fff0d0" strokeWidth="2.8" />
    <path d={aperture} fill={glass} className="campus-window" stroke={frame} strokeWidth="1.55" />
    <path d={`${mullions.map(mullion => `M${mullion} ${2 - height}V0`).join('')}M0 ${5 - height}H${width}`}
      fill="none" stroke={frame} strokeWidth="1.05" />
    {greenhouse && <path d={`M1-9H${width - 1}`} stroke="#558460" strokeWidth="1.1" />}
    <path d={`M2 ${5 - height}l${width * .2} 5-2 .4-2-2m${width * .62} ${height * .37} 3-4-1.3 6Z`}
      fill="#fffce9" opacity=".94" />
    <g transform={`translate(${studio ? width * .2 + 1 : width / 2} -4)`}><WindowDisplay variant={variant} /></g>
    {variant === 'clothes' && <path d={`M1 ${5 - height}Q${width * .25} ${-height - 1} ${width / 2} ${-height - 1}T${width - 1} ${5 - height}`}
      fill="none" stroke="#bb82c7" strokeWidth="2.15" />}
    <path d={`M-1 1H${width + 1}`} stroke="#b48262" strokeWidth="1.75" strokeLinecap="round" />
    <path d={`M0 .5H${width}`} stroke="#ffe1b2" strokeWidth=".65" />
  </g>
}

function Column({ x, height, stone }) {
  return <g transform={`translate(${x} 0)`}>
    <path d={`M-2.8 0v${-height}h5.6V0Z`} fill={stone} stroke="#b78e77" strokeWidth=".7" />
    <path d={`M-1.4-2v${4 - height}`} stroke="#fff2db" strokeWidth="1.05" />
    <path d={`M-3.5-2h7v2.5h-7Zm0 ${4 - height}h7v-2h-7Z`} fill="#f1d0ad" stroke="#b99176" strokeWidth=".6" />
  </g>
}

function Entrance({ design, stone, glass }) {
  return <>
    <path d="M-16 0v-18c0-12 32-12 32 0V0Z" fill={stone} stroke="#cd9f7b" strokeWidth="1.05" />
    <path d="M-14 0v-18c0-10 28-10 28 0V0Z" fill={design.shade} opacity=".9" />
    <path d="M-12.5 0v-18c0-9 25-9 25 0V0Z" className="campus-window" fill={glass} stroke="#94684e" strokeWidth="1.4" />
    <path d="M-12-17h24M0-25V0m-2-10v3m4-3v3" stroke={design.shade} strokeWidth="1.4" />
    <path d="m-10-15 5 5m7-3 6 5m-17 3 3 1m8 1 5-4" fill="none" stroke="#fff7dd" opacity=".8" strokeWidth="1.45" />
    <Column x={-15} height={23} stone={stone} /><Column x={15} height={23} stone={stone} />
    <path d="M-15 .5h30l2.6 3h-35.2ZM-17.6 3.5h35.2l1.7 2.2h-38.6Z" fill="#f3d9b6" stroke="#c2997d" strokeWidth=".7" />
    {design.roof === 'studio' && <path d="M-17-21q17-13 34 0l-1 2.4Q0-30-16-18.6Z"
      fill={design.color} stroke={design.trim} strokeWidth=".9" />}
    {design.roof === 'boutique' && <g>
      {Array.from({ length: 6 }, (_, i) => {
        const top = -13.5 + i * 4.5
        const end = -16.5 + i * 5.5
        return <path key={i} d={`M${top}-28h4.5L${end + 5.5}-21v2.2q-2.75 2.4-5.5 0V-21Z`}
          fill={i % 2 ? design.trim : design.color} stroke={design.shade} strokeWidth=".55" />
      })}
    </g>}
  </>
}

function Facades({ design, faces, height, upper = false, glass, stone }) {
  return faces.map(({ x, y, width, slope }, face) => {
    const glassFront = design.roof === 'garden'
    const boutique = design.roof === 'boutique'
    const bays = width >= 29 ? 2 : 1
    const bay = width / bays
    const windows = upper
      ? Array.from({ length: bays }, (_, i) => [i * bay + 2.1, bay - 4.2, glassFront ? 'curve' : undefined])
      : design.windows[face]
    const entry = !upper && design.entry.face === face
    const recess = !windows.length && !entry && !upper
    const lit = slope < 0 && !recess
    return <g key={face} transform={`matrix(1 ${slope} 0 1 ${x} ${y})`}>
      <rect x="-.12" y={-height} width={width + .24} height={height}
        fill={boutique ? (lit ? '#dfb7da' : '#9466ac') : lit ? '#f1d1a8' : '#c48d69'} />
      {!upper && <path d={`M0-36H${width}v3H0ZM0-7H${width}v2H0Z`} fill="#804432" opacity=".29" />}
      <rect y={-height + 1} width={width} height={upper ? 2.4 : 4.3} fill={lit ? design.color : design.shade} />
      {!upper && <path d={`M0-38H${width}v6L0-35Z`} fill="#532635" opacity=".27" />}
      <path d={`M0 ${upper ? -height + 3 : -height + 6}H${width}M0-1H${width}`} stroke="#f9e6c9" strokeWidth="1.15" />
      <path d={`M0-2.6H${width}v2H0Z`} fill={design.shade} opacity=".82" />
      {recess && <path d={`M1.5-5v-19l${width / 2 - 1.5}-3 ${width / 2 - 1.5} 3v19Z`}
        fill={design.shade} stroke={design.trim} strokeWidth="1.05" opacity=".78" />}
      {boutique && windows.length > 0 && !upper && <path d={`M1-3v-32H${width - 1}v32Z`}
        fill={design.shade} stroke={design.trim} strokeWidth=".95" />}
      {windows.map(([windowX, windowWidth, variant]) =>
        <g key={windowX} transform={upper ? undefined : "translate(0 -4)"}><Window x={windowX} width={windowWidth} height={upper ? 7 : glassFront ? 32 : 30} glass={glass}
          variant={variant} frame={design.shade} /></g>)}
      {entry && <g transform={`translate(${design.entry.x} 0) scale(${design.entry.width} 1.22)`}>
        <Entrance design={design} stone={stone} glass={glass} />
        {boutique && <><Lamp x={-17} y={-9} wall /><Lamp x={17} y={-9} wall /></>}
      </g>}
      <g transform={glassFront ? 'scale(.59 1)' : undefined}><Column x={0} height={height - 1} stone={stone} /></g>
      {face === faces.length - 1 && <Column x={width - 1} height={height - 1} stone={stone} />}
    </g>
  })
}

function StudioRoof({ design, materials }) {
  return <g strokeLinejoin="round">
    {/* The lower gallery sweeps up to meet the taller north-light vault. */}
    <path d="M-56-14Q-44-37-13-29L6-24-18-2-26-6Z" fill={materials.roof} stroke={design.shade} />
    <path d="M-52-15Q-39-34-14-27M-31-8Q-24-23-8-26" fill="none" stroke={design.light} strokeWidth="1.4" />
    <path d="M-47-16Q-41-23-32-25L-19-22Q-28-19-33-12Z" fill={materials.sky} stroke={design.trim} strokeWidth="1.4"/>
    <path d="M-40-14Q-34-21-26-23.5M-41-21L-27-18" fill="none" stroke="#654470" />
    <path d="M-25-6C-17-25 2-38 19-38Q44-38 53-10L20 0-18-2Z" fill={materials.roof} stroke={design.shade} />
    <path d="M-22-6C-12-25 3-36 19-36Q42-36 50-10L43-8Q38-28 20-28C6-28-7-19-14-3Z"
      fill={design.light} stroke={design.trim} strokeWidth="1.2"/>
    <path d="M-11-17Q3-36 20-35Q38-35 46-18L39-16Q31-29 20-29Q7-29-5-15Z" fill={materials.roof}/>
    <path d="M6-28Q16-35 26-33Q37-30 43-18L28-14Q21-24 6-28Z" fill={materials.sky} stroke={design.trim} strokeWidth="1.5"/>
    <path d="M16-32Q30-27 36-16M18-23Q27-26 36-26" stroke="#744368" fill="none"/>
    <path d="M19-31l7 .5 4 2.4-7-.6Z" fill="#fff" opacity=".8"/>
    <path d="M-17-3Q-6-24 9-23M32-10l19-5" fill="none" stroke={design.light} strokeWidth="1.4"/>
    <path d="M19-37v-13" stroke="#855a4e" strokeWidth="1.4"/>
    <path d="M19-49q5-2 9 0t8 0l-3 3 3 3q-4 2-8 0t-9 0Z" fill={design.color} stroke={design.shade} strokeWidth=".75"/>
    <circle cx="19" cy="-50" r="1.4" fill="#ffd15c"/>
  </g>
}

function BoutiqueRoof({ design, materials }) {
  return <g strokeLinejoin="round">
    {/* A single pitched mansard with a recessed glazed crown and flared eaves. */}
    <path d="M-54-15Q-42-19-34-30L-5-39 30-32Q39-20 53-14L24-5 17 1-18 0-25-7Z"
      fill={materials.roof} stroke={design.shade} strokeWidth="1.4"/>
    <path d="M-54-15Q-42-19-34-30L-10-24Q-17-12-25-7Z" fill={design.shade} opacity=".55"/>
    <path d="M30-32Q39-20 53-14L24-5Q18-14 14-25Z" fill={design.light} opacity=".47"/>
    <path d="M-34-30L-5-39 30-32 12-24-11-24Z" fill={design.shade} stroke={design.trim} strokeWidth="1.2"/>
    <path d="M-26-30L-5-36 22-31 10-27-10-27Z" fill={materials.sky} stroke={design.light}/>
    <path d="M-15-28L2-35M-3-27L12-33M-34-29Q-35-20-45-13M30-31Q29-21 39-10M-11-24Q-16-14-25-7M13-24Q17-12 24-5"
      fill="none" stroke={design.trim} strokeWidth="1.1"/>
    <path d="M-52-16L-26-9Q-16-26 0-26T25-8L51-15" stroke={design.light} strokeWidth="2" fill="none"/>
    <path d="M-24-6Q-15-25 0-25T24-6L17 0H-18Z" fill={materials.roof} stroke={design.shade}/>
  </g>
}

function WellnessRoof({ materials }) {
  return <g>
    <ellipse cx="0" cy="-15" rx="51" ry="14" fill="#416f3c" stroke="#91ba4d" strokeWidth="2"/>
    <Planting x={-43} y={-16} scale={.55} flower="#fff2bd" />
    <Planting x={43} y={-16} scale={.55} flower="#fff2bd" />
    <ellipse cy="-13" rx="39" ry="11" fill="#234d3b"/>
    <path d="M-38-15A38 30 0 0 1 38-15A38 10 0 0 1-38-15Z" fill={materials.sky} stroke="#266d73" strokeWidth="1.6"/>
    <path d="M-32-31Q0-20 32-31M-24-38Q0-31 24-38M-37-22Q0-6 37-22" stroke="#235f70" fill="none" strokeWidth="1.25"/>
    <path d="M-32-32Q0-21 32-32M-24-39Q0-32 24-39M-37-23Q0-7 37-23" stroke="#bcf4fc" fill="none"/>
    {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path d="M0-45C12-41 15-24 15-6M0-45C19-43 29-28 30-9M0-45A38 30 0 0 1 38-15"
        fill="none" stroke="#996f43" strokeWidth="2.3"/>
      <path d="M0-45C12-41 15-24 15-6M0-45C19-43 29-28 30-9M0-45A38 30 0 0 1 38-15"
        fill="none" stroke="#ffedba" strokeWidth="1.45"/>
    </g>)}
    <path d="M0-45V-6" stroke="#ffeac0" strokeWidth="1.6"/>
    <path d="M-27-34Q-22-40-11-42L-17-38-26-31ZM5-33l5 4-3 6-4-4Z" fill="#fff" opacity=".65"/>
    <ellipse cy="-45" rx="5" ry="1.6" fill="#ffdb84" stroke="#b67a38"/>
    <path d="M-39-15A39 10 0 0 0 39-15v4A39 10 0 0 1-39-11Z" fill={materials.stone} stroke="#916339"/>
    <path d="M-39-15A39 10 0 0 0 39-15" stroke="#fff8dd" strokeWidth="1.8" fill="none"/>
    {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <Planting x={38} y={-7} scale={.5} flower="#fff2bd" />
      <Planting x={28} y={-4} scale={.36} />
    </g>)}
  </g>
}

const roofComponents = { studio: StudioRoof, boutique: BoutiqueRoof, garden: WellnessRoof }

function Roof({ design, faces, materials, symbol }) {
  const garden = design.roof === 'garden'
  const RoofStructure = roofComponents[design.roof]
  const { x, y, slope } = faces[design.entry.face]
  const signX = x + design.entry.x
  const signY = y + design.entry.x * slope
  const fasciaEdge = design.front.map(([frontX, frontY]) => `${frontX} ${frontY + 4.9}`).join('L')
  return <>
    <path d={softenedOutline([...design.front, ...design.rear], garden ? 5 : 2.5)}
      fill={design.color} stroke={design.trim} strokeWidth="2.05" strokeLinejoin="round" />
    <RoofStructure design={design} materials={materials} />
    {faces.map(({ x: faceX, y: faceY, width, slope: faceSlope }, face) =>
      <g key={face} transform={`matrix(1 ${faceSlope} 0 1 ${faceX} ${faceY})`}>
        <path d={`M-.22-1.6H${width + .22}v4H-.22Z`} fill={materials.stone} />
        <path d={`M-.22 2.4H${width + .22}v2.35H-.22Z`} fill={faceSlope < 0 ? design.color : design.shade} />
      </g>)}
    <path d={`M${fasciaEdge}`} fill="none" stroke="#fff1ca" strokeWidth=".85" strokeLinejoin="round" />
    {garden && <g fill="#89a450">
      <path d="M-45-4q3 1 5 7-5-2-6-4-4-1-3-3Zm7 3q5 1 5 6-5-1-5-6Zm70 1q7-4 6-7-5 0-8 6 0 4 2 6 2-3 0-5Z" />
      <path d="M-39-2q-3 3-3 9m78-14q-2 5-6 10" fill="none" stroke="#607c40" strokeWidth="1.4" />
    </g>}
    <g transform={`matrix(1 ${slope} 0 1 ${signX} ${signY}) scale(1.17 1.24)`}>
      {design.roof === 'boutique' && <path d="M-19 2l4.5-5.5h29L19 2v2.5h-38Z"
        fill={design.shade} stroke={design.trim} strokeWidth=".85" strokeLinejoin="round" />}
      <path d="M-16 1v-4q0-15 15-15t16 15v4l3 2v3h-35V3Z" fill={design.shade} stroke="#9b705e" strokeWidth="1.1" />
      <path d="M-14 2v-4q0-14 14-14t14 14v4Z" fill={design.shade} stroke={design.trim} strokeWidth="1.6" />
      <path d="M-12 0v-2q0-12 12-12t12 12v2" fill="none" stroke={design.light} strokeWidth=".75" />
      <g transform="translate(0 -7) scale(.86)">{symbol}</g>
      <path d="M-16 1h32l2 2H-18Z" fill={materials.stone} stroke={design.trim} strokeWidth=".65" />
      <path d="M-18 3h36v3h-36Z" fill={design.shade} stroke={design.trim} strokeWidth=".75" />
    </g>
  </>
}
export function IllustratedStoreBuilding({ type, level, rise, celebrating, symbol, children }) {
  const id = useId()
  const design = designs[type]
  const materials = {
    roof: `url(#${id}-roof)`, sky: `url(#${id}-sky)`,
    glass: `url(#${id}-window)`, stone: `url(#${id}-stone)`,
  }
  const lift = (level - 1) * CAMPUS_STORY_HEIGHT
  const faces = facadeSegments(design.front)
  const garden = design.roof === 'garden'
  const pavement = [...design.front, ...design.rear].map(([x, y]) => [x * 1.19, y * 1.25 + 7])
  const platform = softenedOutline(pavement, garden ? 8 : 4)
  const blossoms = design.roof === 'garden' ? '#fff2b4' : '#f478a3'
  return <g className={`building-illustration ${celebrating ? 'unlock-celebrate' : ''}`} data-architecture={type}>
    <CampusBuildingMaterials id={id} />
    <defs>
      <linearGradient id={`${id}-roof`} x2=".16" y2="1">
        <stop stopColor={design.light} /><stop offset=".5" stopColor={design.color} /><stop offset="1" stopColor={design.shade} />
      </linearGradient>
      <linearGradient id={`${id}-sky`} x2=".8" y2="1">
        <stop stopColor={design.roof === 'garden' ? '#81d2d3' : '#daf4ff'} />
        <stop offset=".57" stopColor={design.roof === 'garden' ? '#389eaa' : '#9bc3e2'} />
        <stop offset="1" stopColor={design.roof === 'garden' ? '#247883' : '#6493bc'} />
      </linearGradient>
    </defs>
    <path d={platform} transform="translate(3 4)" fill="#544638" opacity=".2" stroke="#544638" strokeWidth="2.25" />
    <path d={platform} transform="translate(0 2.5)" fill="#b5957b" stroke="#a5836d" strokeWidth=".8" />
    <path d={platform} fill="#efdbb7" stroke="#cfaf8b" strokeWidth="1.05" />
    {faces.map(({ x, y, width, slope }, face) => (
      <path key={face} transform={`matrix(1 ${slope} 0 1 ${x} ${y + 2})`}
        d={`M0 1H${width}m${-width / 2} 0v2.1`} stroke="#cdb38e" strokeWidth=".55" fill="none" />
    ))}
    <g data-building-floor="1"><Facades design={design} faces={faces} height={groundHeight} glass={materials.glass} stone={materials.stone} /></g>
    {Array.from({ length: level - 1 }, (_, i) => <g key={i} data-building-floor={i + 2} transform={`translate(0 ${-groundHeight - i * CAMPUS_STORY_HEIGHT})`}>
      <g className={i >= level - 1 - rise ? 'architecture-new-floor' : undefined}>
        <Facades design={design} faces={faces} height={CAMPUS_STORY_HEIGHT} upper glass={materials.glass} stone={materials.stone} />
      </g>
    </g>)}
    <g transform={`translate(0 ${-groundHeight - lift})`}>
      <g className={rise ? 'architecture-rising-roof' : undefined} style={{ '--roof-rise': `${rise * CAMPUS_STORY_HEIGHT}px` }}>
        <Roof design={design} faces={faces} materials={materials} symbol={symbol} />
      </g>
    </g>
    <Planting x={-58} y={-7} scale={.74} />
    <Planting x={-49} y={-4} scale={.55} flower={blossoms} />
    <Planting x={53} y={-4} scale={.72} />
    <Planting x={46} y={-1} scale={.55} flower={blossoms} />
    {!garden && <>
      <Planting x={-38} y={-2} scale={.4} flower={blossoms} />
      <Planting x={35} y={1} scale={.44} flower={blossoms} />
    </>}
    {design.roof === 'studio' && <StudioEasel />}
    {garden && <>
      <Planting x={-37} y={0} scale={.51} flower={blossoms} />
      <Planting x={-27} y={3} scale={.38} flower={blossoms} />
      <Planting x={23} y={3} scale={.51} flower={blossoms} />
      <Planting x={34} y={0} scale={.4} flower={blossoms} />
    </>}
    <Lamp x={-41} y={-1} /><Lamp x={39} y={-1} />
    {children}
  </g>
}
