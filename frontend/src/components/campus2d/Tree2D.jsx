import { campusObjectButton } from './campusObjectButton'

export function Tree2D({ x, y, scale = 1, size = 'md', onClick, variant = 'leaf', name = `${variant} tree` }) {
  const s = scale * ({ lg: 1.27, md: 1, sm: .73 }[size] ?? 1)
  const colors = variant === 'cherry' ? ['#933b64','#d4558d','#f58cbc','#ffd0df'] : ['#285b35','#3b8545','#75b950','#b0d970']
  return <g className="campus-env" transform={`translate(${x} ${y}) scale(${s})`} {...campusObjectButton(name, onClick)}>
    <ellipse cx="4" cy="1" rx="19" ry="7" fill="#294534" opacity=".24"/>
    <path d="M-4 0-2-29 3-31 6 0 0 3Z" fill="#875439" stroke="#744429"/>
    <g className="tree-sway">
      {variant === 'pine' ? [-16,-26,-36].map((level,i) => <g key={level} transform={`translate(0 ${level}) scale(${1-i*.16})`}><path d="M-15 1 0-26 15 1Q0 13-15 1Z" fill={colors[1]} stroke={colors[0]}/><path d="M0-25-6-1Q0 4 9 2Z" fill={colors[2]}/></g>) :
        <>
          <path d="M-19-15Q-30-24-19-40Q-16-52-4-49Q9-56 16-42Q31-39 26-25Q29-12 12-11Q-1-4-19-15Z" fill={colors[0]}/>
          {[[-17,-27,11],[-10,-38,12],[4,-43,13],[16,-31,12],[4,-21,13],[-5,-30,12]].map(([cx,cy,r],i) =>
            <g key={i}><circle cx={cx} cy={cy} r={r} fill={colors[i % 2 + 1]}/><path d={`M${cx-r*.6} ${cy-2}q3-7 11-6`} stroke={colors[3]} fill="none" opacity=".62" strokeWidth="3" strokeLinecap="round"/></g>)}
        </>}
    </g>
  </g>
}
