import { CAMPUS_STORY_HEIGHT, CampusEntrance, CampusPlanter } from './CampusBuildingDetails'

const ivory = '#fff0d5'

function BuildingWindow({ width, height, glass, detailed }) {
  const arch = `M0 0V${3 - height}Q${width / 2} ${-height - 3} ${width} ${3 - height}V0Z`
  return <g>
    <path d={arch} fill="#8a644f" stroke="#ffeacb" strokeWidth="2.5" />
    <path className="campus-window" d={arch} fill={glass} stroke={detailed ? '#633d37' : '#8b644d'} strokeWidth={detailed ? 1.65 : 1.15} />
    {detailed && <path d={`M1 ${4-height}H${width-1}L1 ${12-height}ZM1-2L${width-1} -10V-7L4-2Z`}
      fill="#fffde5" opacity=".58"/>}
    <path d={`M${width / 2} ${1 - height}V0M0 ${-height * .45}H${width}`} fill="none" stroke="#926646" strokeWidth=".8" />
    <path d={`m2 ${5 - height} 2.4-2m${width / 2} 6 2-1.4`} stroke="#fff6db" strokeWidth="1" opacity=".9" />
    <path d={`M-1 1H${width + 1}`} stroke="#b68968" strokeWidth="1.5" strokeLinecap="round" />
  </g>
}

function StoneColumn({ x, height, stone }) {
  return <g transform={`translate(${x} 0)`}>
    <path d={`M-2.75 0v${-height}h5.5V0Z`} fill={stone} stroke="#ac8163" strokeWidth=".85" />
    <path d={`M-1.4-2v${5 - height}`} stroke="#fff4dc" strokeWidth="1.3" />
    <path d={`M-3.6-2H3.6v2.5h-7.2Zm0 ${5 - height}h7.2v-2.5h-7.2Z`} fill="#f5d6ad" stroke="#b78b69" strokeWidth=".55" />
  </g>
}

function EntrancePortico({ accent, awning, glass, stone, level }) {
  return <g transform="translate(0 12)">
    <path d="M-16 0v-20Q0-34 16-20V0Z" fill="#a97652" stroke={ivory} strokeWidth="2.25" />
    <path d="M-14-1v-19Q0-31 14-20V-1Z" fill={accent} stroke="#b58663" strokeWidth="1" />
    <CampusEntrance glass={glass} trim={ivory} stage={level} />
    <StoneColumn x={-13.5} height={21} stone={stone} />
    <StoneColumn x={13.5} height={21} stone={stone} />
    <path d="M-17-21q17-13 34 0l-2 3Q0-29-15-18Z" fill={stone} stroke="#af8062" strokeWidth=".9" />
    <path d="M-10-25Q0-30 10-25" fill="none" stroke="#fff3dc" strokeWidth="1" />
    {awning && <g transform="translate(0 -19)">
      {Array.from({ length: 8 }, (_, i) => {
        const ridge = -13 + i * 3.25
        const hem = -15 + i * 3.75
        return <path key={i} d={`M${ridge}-2h3.25L${hem + 3.75} 2v2q-1.9 1.65-3.75 0V2Z`}
          fill={i % 2 ? ivory : awning} stroke="#ae8369" strokeWidth=".45" />
      })}
    </g>}
  </g>
}

const polygon = (points, offset = 0) => points.map(([x, y]) => `${x},${y + offset}`).join(' ')

export function StoneCampusStructure({
  type, width, height, depth = 1, level, rise, celebrating, palette, accent, awning, roof, children, plan,
}) {
  const { stone, glass, coolGlass } = palette
  const porch = Math.min(19, width * .56)
  const front = plan?.front ?? [[-width, -7], [-width * .7, 5], [-porch, 12], [porch, 12], [width * .7, 5], [width, -7]]
  const footprint = [...front, [width * .64, -19 * depth], [0, -27 * depth], [-width * .64, -19 * depth]]
  const foundation = footprint.map(([x, y]) => [x * 1.1, y * 1.12])
  const top = height + (level - 1) * CAMPUS_STORY_HEIGHT
  return <g className={`building-illustration ${celebrating ? 'unlock-celebrate' : ''}`} data-architecture={type}>
    <ellipse cy={plan ? 6 : 9} rx={width + 9} ry={(plan ? 11 : 14) * depth} fill="#49372e" opacity=".19" />
    <polygon points={polygon(foundation, 4)} fill="#b38969" stroke="#a37e65" strokeWidth=".8" />
    <polygon points={polygon(foundation)} fill="#f1d9b6" stroke={ivory} strokeWidth="1.2" />
    {Array.from({ length: level }, (_, i) => {
      const ground = i === 0
      const storey = ground ? height : CAMPUS_STORY_HEIGHT
      const elevation = ground ? 0 : height + (i - 1) * CAMPUS_STORY_HEIGHT
      return <g key={i} transform={`translate(0 ${-elevation})`} data-building-floor={i + 1}>
        <g className={i >= level - rise ? 'architecture-new-floor' : undefined}>
          {front.slice(0, -1).map(([x, y], face) => {
            const [rightX, rightY] = front[face + 1]
            const span = rightX - x
            const center = face === (front.length - 2) / 2
            const panes = center && span >= 33 ? 2 : 1
            const paneWidth = span / panes - 5
            const paneHeight = ground ? Math.min(plan ? 31 : 21, height - 11) : 6.8
            return <g key={face} transform={`matrix(1 ${(rightY - y) / span} 0 1 ${x} ${y})`}>
              <rect x="-.15" y={-storey} width={span + .3} height={storey}
                fill={plan?.walls[face] ?? ['#e2b489', '#f4d1a7', '#f8deb9', '#e8bb90', '#cca07d'][face]} />
              {plan && ground && <path d={`M0 ${-storey}H${span}v11L0 ${9-storey}ZM0-4H${span}v4H0Z`} fill={plan.shadow} />}
              <path d={`M0 ${-storey + 4}H${span}v${ground ? 4 : 1.7}H0Z`} fill={accent} />
              <path d={`M0 ${-storey + 3}H${span}M0-1H${span}`} stroke={ivory} strokeWidth="1.2" />
              {paneWidth >= 3 && (!center || !ground) && Array.from({ length: panes }, (_, n) => <g key={n}
                transform={`translate(${2.5 + n * span / panes} ${ground ? -4 : -2.1})`}>
                <BuildingWindow width={paneWidth} height={paneHeight} detailed={plan && ground && paneWidth > 7}
                  glass={ground && (plan ? plan.glazing.includes(face) : face === 0 || face === 4) ? coolGlass : glass} />
              </g>)}
              {(ground || center) && <StoneColumn x={.75} height={storey - 1.65} stone={stone} />}
              {face === front.length - 2 && ground && <StoneColumn x={span - .35} height={storey - 1.65} stone={stone} />}
            </g>
          })}
          <polygon points={polygon(footprint, -storey)} fill="#ead0ab" />
        </g>
      </g>
    })}
    <g transform={`translate(0 ${-top})`}>
      <g className={rise ? 'architecture-rising-roof' : undefined} style={{ '--roof-rise': `${rise * CAMPUS_STORY_HEIGHT}px` }}>
        <polygon points={polygon(footprint, 3)} fill={stone} stroke="#bc8a67" strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points={polygon(footprint)} fill={accent} stroke={ivory} strokeWidth="2.35" strokeLinejoin="round" />
        {roof}
      </g>
      {rise > 0 && <g className="architecture-particles" fill={ivory} aria-hidden="true">
        {[-24, -12, 0, 12, 24].map((x, i) => <circle key={x} cx={x} cy={-3 - i % 3 * 6} r={i % 2 ? 1.6 : 2.4} />)}
      </g>}
    </g>
    <g transform={plan ? `translate(0 12) scale(1 ${plan.entry}) translate(0 -12)` : undefined}>
      <EntrancePortico accent={accent} awning={awning} glass={glass} stone={stone} level={level} />
    </g>
    <CampusPlanter x={-width * .79} y={8} scale={.69} flowers />
    <CampusPlanter x={width * .71} y={12} scale={.74} flowers={level > 1} />
    {children}
  </g>
}
