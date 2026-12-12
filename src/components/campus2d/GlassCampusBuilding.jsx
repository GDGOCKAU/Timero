import { useId } from 'react'
import { CampusBuildingMaterials, CampusPlanter, RoofMount } from './CampusBuildingDetails'
import { InnovationHubRoof } from './InnovationHubRoof'
import { StoneCampusStructure } from './StoneCampusStructure'

const designs = {
  house: {
    width: 49, height: 34, color: '#e88137', structure: CottageRoof,
    front: [[-49,-6],[-28,2],[-18,12],[18,12],[27,2],[49,-8]],
    walls: ['#cc8751','#95502c','#ffdf9f','#b06235','#efb777'], entry: 1, glazing: [], shadow: '#833e21',
  },
  innovation: {
    width: 55, height: 39, color: '#359bd4', structure: InnovationHubRoof,
    front: [[-55,-8],[-43,3],[-19,12],[19,12],[43,3],[55,-8]],
    walls: ['#497e9d','#95cbe1','#fff1d0','#80b5cc','#386a91'], entry: 1.14, glazing: [0,4], shadow: '#194978',
  },
  community: {
    width: 56, height: 42, color: '#ec873d', structure: HallRoof,
    front: [[-56,-9],[-32,1],[-20,12],[20,12],[32,1],[56,-9]],
    walls: ['#d4915d','#b76b40','#ffe4b0','#c87c48','#efbb82'], entry: 1.21, glazing: [1,3], shadow: '#943e1e',
  },
  'focus-tower': {
    width: 40, height: 49, roof: 'high-dome', color: '#328bcc', structure: FocusTowerDome,
    front: [[-40,-6],[-32,4],[-17,12],[17,12],[32,4],[40,-6]],
    walls: ['#ad805c','#e9be89','#fff1d2','#f6d59c','#ac7341'], entry: 1.45, glazing: [1,3], shadow: '#174783',
  },
  tower: {
    width: 29, height: 45, roof: 'spire', color: '#407fca', structure: ClockSpire,
    front: [[-29,-2],[-16,12],[16,12],[29,-2]],
    walls: ['#b88658','#f9dab2','#dc9956'], entry: 1.34, glazing: [], shadow: '#193f77',
  },
  landmark: {
    width: 56, height: 39, roof: 'pavilion', color: '#ad79cf', structure: PavilionCanopy,
    front: [[-56,-8],[-39,4],[-20,12],[20,12],[39,4],[56,-8]],
    walls: ['#c88264','#f4c894','#fff1d4','#ffd998','#ae6e50'], entry: 1.16, glazing: [0,4], shadow: '#542573',
  },
}

export function hasGlassCampusBuilding(type) {
  return Object.hasOwn(designs, type)
}

function Flag({ x }) {
  return <g transform={`translate(${x} -13)`}>
    <ellipse cy="2" rx="4.2" ry="1.8" fill="#b48461" />
    <ellipse cy="1" rx="3.5" ry="1.4" fill="#f9dfb4" />
    <path d="M0 1v-24" stroke="#886245" strokeWidth="1.55" />
    <path d="M.6-22q5-2 9 1 4 2 7 1 3 3-3 4-4 0-7 2-3 1-6 0Z" fill="#ffcb4c" stroke="#db9224" strokeWidth=".7" />
    <path d="M2-21q4 0 7 2l4 1" fill="none" stroke="#fff19e" />
    <circle cy="-24" r="1.5" fill="#a5704c" />
    <ellipse cy="1" rx="2.4" ry="1" fill="#94664d" />
  </g>
}

function FocusTowerDome({ stone, symbol, blue }) {
  return <g strokeLinejoin="round">
    {/* Recessed observation gallery between the cornice and the dome. */}
    <path d="M-36-17Q0 1 36-17V-3Q0 18-36-3Z" fill="#16457a" stroke="#193560"/>
    <path d="M-35-14Q0 4 35-14V-5Q0 14-35-5Z" fill="#78c6ed"/>
    {[-32,-25,-16,16,25,32].map(x =>
      <path key={x} d={`M${x} ${-5-x*x/130}v11`} stroke="#ffdc91" strokeWidth="2.2"/>)}
    <path d="M-37-4Q0 16 37-4V0Q0 21-37 0Z" fill={stone} stroke="#ac713b"/>
    <path d="M-34-17A34 31 0 0 1 34-17Q0 1-34-17Z" fill={blue} stroke="#164683" strokeWidth="1.6"/>
    <path d="M-31-30Q0-18 31-30M-24-39Q0-30 24-39M-34-20Q0-3 34-20"
      fill="none" stroke="#bcf3ff" strokeWidth="1.2"/>
    <path d="M-22-12Q-21-40 0-48Q21-40 22-12M0-48V-8" fill="none" stroke="#f4f9ff" strokeWidth="1.8"/>
    <path d="M-29-29Q-24-41-9-44L-17-38-23-28Z" fill="#fff" opacity=".53"/>
    <path d="M-36-18Q0 0 36-18V-13Q0 6-36-13Z" fill={stone} stroke="#98572f"/>
    <path d="M-36-18Q0 0 36-18" fill="none" stroke="#fff5d6" strokeWidth="2"/>
    <ellipse cy="-48" rx="5" ry="2" fill="#ffca4d" stroke="#945728"/>
    <g transform="translate(0 -35) scale(.91)"><Flag x={0}/></g>
    <path d="M-17 10V-7A17 17 0 0 1 17-7V10Z" fill="#174a92" stroke="#914f29" strokeWidth="5"/>
    <path d="M-17 10V-7A17 17 0 0 1 17-7V10Z" fill={blue} stroke="#ffde8d" strokeWidth="3"/>
    <path d="M-7-15H7L0-7ZM-7 1H7L0-6Z" fill="#ffbd37"/>
    <g transform="translate(0 -7) scale(1.15)">{symbol}</g>
    <RoofMount width={20} y={9} stone={stone}/>
  </g>
}

function ClockSpire({ stone, blue }) {
  return <g strokeLinejoin="round">
    {/* A clock chamber with a recessed dial and two angled returns. */}
    <path d="M-28-27L-16-19H16L28-27V0L16 10H-16L-28 0Z" fill={stone} stroke="#955632" strokeWidth="1.5"/>
    {[-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path d="M18-17L26-22V-2L18 5Z" fill="#244474" stroke="#a47343"/>
      <path d="M21-14L24-16V-4L21-2Z" fill="#ffcd5c"/>
      <path d="M28-22V-1M17-18V6" stroke="#fff2ce" strokeWidth="2"/>
    </g>)}
    <path d="M-31-27L0-63 31-27 16-19H-16Z" fill={blue} stroke="#213f77" strokeWidth="1.5"/>
    <path d="M-31-27L0-63-16-19ZM0-63L16-19 31-27Z" fill="#1b397c" opacity=".74"/>
    <path d="M-16-19L0-63 16-19M0-63V-19" fill="none" stroke="#a9ddff" strokeWidth="1.55"/>
    <path d="M-31-28L-16-20H16L31-28V-23L16-15H-16L-31-23Z" fill={stone} stroke="#a4673f"/>
    <path d="M-31-28L-16-20H16L31-28" fill="none" stroke="#fff3ca" strokeWidth="2"/>
    <path d="M0-61V-72" stroke="#94551d" strokeWidth="2"/>
    <circle cy="-63" r="4.2" fill="#ffbf30" stroke="#ae641f"/>
    <circle cx="-1" cy="-64" r="1.6" fill="#fff5a6"/>
    <g transform="translate(0 -5)">
      <circle r="18.5" fill={stone} stroke="#874828" strokeWidth="1.5"/>
      <circle r="16" fill="#fff9e8" stroke="#eea629" strokeWidth="3.4"/>
      <circle r="14.4" fill="none" stroke="#84452a"/>
      {Array.from({length:12}, (_,i) => <path key={i} transform={`rotate(${i*30})`} d="M0-13V-10.5"
        stroke={i%3 ? '#b57642' : '#553633'} strokeWidth={i%3 ? 1.25 : 2.35}/>)}
      <path d="M-6-4L0 0 7-7" fill="none" stroke="#203154" strokeWidth="2.4" strokeLinecap="round"/>
      <circle r="2.1" fill="#dd7623"/>
    </g>
  </g>
}

function PavilionCanopy({ stone, symbol, purple }) {
  return <g strokeLinejoin="round">
    {/* The pitched panels terminate over the same piers as the front wall. */}
    <path d="M-56-8Q-35-11-19-30L0-38 19-30Q35-11 56-8L39 4 20 12H-20L-39 4Z"
      fill={purple} stroke="#714085" strokeWidth="1.8"/>
    {[-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path d="M0-38L19-30Q35-11 56-8L39 4Q15-6 0-38Z" fill="#69348e" opacity=".64"/>
      <path d="M0-38Q15-6 39 4M0-38Q6-7 20 12M19-30Q28-16 56-8" fill="none" stroke="#f8cb84" strokeWidth="1.6"/>
      <path d="M-1-20Q13-9 30-11L23-16 10-17Z" fill="#edbaff" opacity=".38"/>
      <g transform="translate(49 4)"><Flag x={0}/></g>
    </g>)}
    <path d="M-57-10L-39 2-20 10H20L39 2 57-10V-5L39 7 20 15H-20L-39 7-57-5Z"
      fill={stone} stroke="#a05738" strokeWidth="1.2"/>
    <path d="M-57-10L-39 2-20 10H20L39 2 57-10" fill="none" stroke="#fff5de" strokeWidth="2.2"/>
    <path d="M-8-34L0-42 8-34Z" fill="#ffc74a" stroke="#9e5b32"/>
    <path d="M-19 10V3A19 19 0 0 1 19 3V10Z" fill="#64298a" stroke="#84472e" strokeWidth="5"/>
    <path d="M-19 10V3A19 19 0 0 1 19 3V10Z" fill={purple} stroke="#ffe6af" strokeWidth="3"/>
    <g transform="translate(0 -2) scale(1.1)">
      <path d="M0-9 3-3 10-2 5 3 6 10 0 7-6 10-5 3-10-2-3-3Z" fill="#ffca31"/>
      {symbol}
    </g>
    <RoofMount width={22} y={10} stone={stone}/>
  </g>
}

function CottageRoof({ stone, symbol, clay }) {
  return <g strokeLinejoin="round">
    {/* A tiled hip roof with a cross-gable over the reading porch. */}
    <path d="M-52-6L-24-34 13-40 51-8 27 2 18 12H-18L-28 2Z" fill={clay} stroke="#813f25" strokeWidth="1.7"/>
    <path d="M-52-6L-24-34 13-40-28 2Z" fill="#bb4d22"/>
    <path d="M13-40L51-8 27 2Z" fill="#a64622"/>
    <path d="M-44-14L-20-7M-37-21L-14-14M-30-28L-8-22M-18-35L1-30
      M32-24L21-20M41-16L24-10M-12-16L20-24M-5-24L17-30"
      stroke="#ffb557" strokeWidth="1.6" fill="none"/>
    <path d="M-52-6L-28 2 13-40 27 2 51-8M-24-34L13-40"
      stroke="#ffc87a" strokeWidth="2.5" fill="none"/>
    <path d="M-52-6L-28 2-18 12H18L27 2 51-8V-4L27 6 18 16H-18L-28 6-52-2Z"
      fill={stone} stroke="#854124"/>
    <g transform="translate(-30 -22)">
      <path d="M-5 0V-17L7-18V-5L0 2Z" fill="#ba5734" stroke="#7a432e"/>
      <path d="M0 1V-15L7-18V-6Z" fill="#863c27"/>
      <path d="M-7-17L1-20 9-18V-14L1-11-7-13Z" fill={stone} stroke="#945339"/>
      <path d="M-5-17L1-19 7-18 1-16Z" fill="#583432"/>
      <path d="M-5-8L0-7 7-10M-3-8V-12" stroke="#ec9a61" fill="none"/>
    </g>
    <path d="M-20 11V-3L0-23 20-3V11Z" fill="#9f4221" stroke="#ffdda0" strokeWidth="2.4"/>
    <path d="M-24-2L0-27 24-2" stroke="#803a21" fill="none" strokeWidth="6"/>
    <path d="M-24-3L0-28 24-3" stroke="#ffdfab" fill="none" strokeWidth="3"/>
    <path d="M-13 8V-2Q0-19 13-2V8Z" fill="#d5622c"/>
    <g transform="translate(0 -1) scale(1.12)">{symbol}</g>
    <RoofMount width={21} y={10} stone={stone}/>
  </g>
}

function HallRoof({ stone, symbol, clay }) {
  return <g strokeLinejoin="round">
    {/* Lower wings meet a raised vaulted entrance between two flag terraces. */}
    {[-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path d="M0-28L36-20 57-9 32 1 20 12 0 9Z" fill="#a64b25" stroke="#ffd194"/>
      <path d="M10-27Q33-27 54-10L31-1 12-7Z" fill={clay} stroke="#ffdc9c" strokeWidth="1.6"/>
      <path d="M18-21Q32-20 44-7M13-17Q25-16 34-3" fill="none" stroke="#ffcf75" strokeWidth="1.3"/>
      <path d="M57-10L32 0 20 11V16L32 5 57-5Z" fill={stone} stroke="#a26032"/>
      <path d="M57-10L32 0 20 11" fill="none" stroke="#fff7d8" strokeWidth="2"/>
      <g transform="translate(47 2)"><Flag x={0}/></g>
    </g>)}
    <path d="M-30 1V-9A30 28 0 0 1 30-9V1L19 11H-19Z" fill={clay} stroke="#88452b" strokeWidth="1.8"/>
    <path d="M-28-3V-9A28 26 0 0 1 28-9V-3M-23 2V-5A23 23 0 0 1 23-5V2"
      fill="none" stroke="#ffdf9e" strokeWidth="2.1"/>
    <path d="M-21 11V-1A21 21 0 0 1 21-1V11Z" fill="#a7401d" stroke="#ffedc2" strokeWidth="2.8"/>
    <path d="M-17 9V-1A17 17 0 0 1 17-1V9Z" fill="#dc6525" stroke="#fca543"/>
    <g transform="translate(0 -4) scale(1.22)">{symbol}</g>
    <RoofMount width={24} y={10} stone={stone}/>
    <path d="M-22 14H22L19 17H-19Z" fill="#943d1f" stroke="#f8b342"/>
  </g>
}

export function GlassCampusBuilding({ type, level, rise, celebrating, symbol, children }) {
  const id = useId()
  const design = designs[type]
  const { width, height, roof, color } = design
  const Structure = design.structure
  const innovation = type === 'innovation'
  const tiled = type === 'house' || type === 'community'
  const palette = {
    stone: `url(#${id}-stone)`,
    glass: `url(#${id}-lantern)`,
    coolGlass: `url(#${id}-cool-window)`,
  }
  const roofArt = <Structure stone={palette.stone} symbol={symbol} blue={`url(#${id}-azure)`}
    purple={`url(#${id}-purple)`} clay={`url(#${id}-clay)`}/>
  return <>
    <CampusBuildingMaterials id={id} />
    <defs>
      <linearGradient id={`${id}-lantern`} x2=".2" y2="1">
        <stop stopColor="#d87b28"/><stop offset=".42" stopColor="#ffcf40"/>
        <stop offset=".73" stopColor="#fff7aa"/><stop offset="1" stopColor="#f1a12d"/>
      </linearGradient>
      {tiled ? <linearGradient id={`${id}-clay`} x2=".18" y2="1">
        <stop stopColor="#ffdb89"/><stop offset=".4" stopColor="#fa8b38"/><stop offset="1" stopColor="#a03b1c"/>
      </linearGradient> : type === 'landmark' ? <linearGradient id={`${id}-purple`} x2=".18" y2="1">
        <stop stopColor="#dda1f8"/><stop offset=".5" stopColor="#ac5ed0"/><stop offset="1" stopColor="#672a8c"/>
      </linearGradient> : <radialGradient id={`${id}-azure`} cx=".32" cy=".22" r=".8">
        <stop stopColor="#70dcff"/><stop offset=".54" stopColor="#218ce3"/><stop offset="1" stopColor="#173883"/>
      </radialGradient>}
    </defs>
    <StoneCampusStructure plan={design} type={type} width={width} height={height}
      depth={roof === 'spire' || roof === 'high-dome' ? .75 : 1}
      level={level} rise={rise} celebrating={celebrating} palette={palette}
      accent={color} awning={innovation ? '#4a8dca' : undefined} roof={roofArt}>
      {[-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
        <CampusPlanter x={width - 1} y={1} scale={.65} flowers/>
        {type === 'community' && <>
          <path d="M18 11V-25H24V8Z" fill={palette.stone} stroke="#a76738"/>
          <path d="M17-24H25M17 9H25" stroke="#ffbd55" strokeWidth="3.4"/>
          <CampusPlanter x={29} y={9} scale={.63} flowers/>
        </>}
        {type === 'house' && <g transform="translate(23 6)">
          <path d="M-2-17H2L3-10H-3Z" fill="#ffe253" stroke="#7b391c" strokeWidth="1.5"/>
          <path d="M-4-17L0-21 4-17Z" fill="#70321a"/>
          <CampusPlanter x={4} y={3} scale={.62} flowers/>
        </g>}
        {type === 'landmark' && <>
          <CampusPlanter x={27} y={11} scale={.58} flowers/>
          <path d="M18 10V-22H23V8Z" fill={palette.stone} stroke="#bd7a40"/>
          <path d="M17-21H24M17 8H24" stroke="#f7b949" strokeWidth="3"/>
        </>}
      </g>)}
      {children}
    </StoneCampusStructure>
  </>
}
