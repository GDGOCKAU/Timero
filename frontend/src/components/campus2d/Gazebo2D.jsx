import { useId } from 'react'
import { Tree2D } from './Tree2D'

function Blossom({ x, y, scale = 1, pale = false }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} fill={pale ? '#fff3d0' : '#f494b2'}>
    <path d="M0-1C-5-6 1-8 2-4 6-7 9-2 5 0 10 2 6 7 2 4 0 9-5 6-4 2-8 1-5-4 0-1Z" />
    <circle cx="1" cy=".6" r="1.65" fill="#ffd365" />
  </g>
}

function Vines({ x, y, scale = 1 }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M-13 0Q0-8 13 0 8 4 10 14 7 19 6 23 2 14-3 9-8 13-15 7Z" fill="#49743e" />
    <path d="M-11 3q0-9 5-8 4-3 6 2 7-3 9 2 0 4-3 5 5 1 5 5-2 4-7 2 5 4 2 8-5-4-5-10Q-6 11-11 3Z" fill="#78a34b" />
    <path d="M-12 5q6 0 8-7m7 13 1-8" fill="none" stroke="#a3bc58" strokeWidth="1.1" />
    <Blossom x={-7} y={2} scale={.6} /><Blossom x={3} y={0} scale={.55} /><Blossom x={7} y={8} scale={.45} />
  </g>
}

function Column({ x, y, back = false }) {
  return <g transform={`translate(${x} ${y})`} opacity={back ? '.83' : '1'}>
    <path d="M-4 1 1 3 5 1 0-1Z" fill="#c79466" />
    <path d="M-4-38v39L1 3v-40Z" fill="#f8dca6" stroke="#ba8a5d" strokeWidth=".7" />
    <path d="M1-37V3l4-2v-40Z" fill="#d49f69" />
    <path d="M-4-35v9l9-2v-11Z" fill="#9f6940" />
    <path d="M-5-13v3l6 2 5-2v-3l-5 2Z" fill="#fff0cc" stroke="#c39564" strokeWidth=".6" />
    <path d="M-2-8v7m0-20v6" stroke="#fff1d1" strokeWidth=".8" />
  </g>
}

function Lantern({ x, y, standing = false }) {
  return <g transform={`translate(${x} ${y})`}>
    {standing ? <path d="M0 1v-9m-3 10h6" fill="none" stroke="#5b5561" strokeWidth="1.6" strokeLinecap="round" />
      : <path d="M0-17v4" stroke="#7b5035" strokeWidth="1.25" />}
    <path d="M-4-12h8l-1 6-3 1-3-1Z" className="lamp-glow" fill="#ffe096" stroke="#ad7341" strokeWidth=".7" />
    <path d="M-4.7-12 0-15l4.7 3-4.7 1Z" fill="#825d46" />
    <path d="M0-11v5m-3-1 3 1 3-1" stroke="#d28c38" strokeWidth=".7" fill="none" />
    <path d="M-2-10h1v3h-1Z" fill="#fff8c8" />
  </g>
}

export function Gazebo2D({ x, y, scale = 1, onClick }) {
  const id = useId()
  return <g className="campus-env gazebo-2d" transform={`translate(${x} ${y}) scale(${scale})`}
    role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} aria-label={onClick ? 'Gazebo' : undefined}
    onClick={onClick} onKeyDown={onClick ? event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick() }
    } : undefined}>
    <defs>
      <linearGradient id={`${id}-roof`} x1="25%" y1="10%" x2="65%" y2="100%">
        <stop offset="0" stopColor="#6389be" /><stop offset=".6" stopColor="#375480" /><stop offset="1" stopColor="#263c60" />
      </linearGradient>
      <linearGradient id={`${id}-gold`} x1="10%" y1="0%" x2="90%" y2="80%">
        <stop offset="0" stopColor="#fff4b4" /><stop offset=".48" stopColor="#f4bf56" /><stop offset="1" stopColor="#ae7330" />
      </linearGradient>
    </defs>
    <Tree2D x={29} y={-15} variant="cherry" scale={.69} />
    <ellipse cy="7" rx="32" ry="11" fill="#334b38" opacity=".18" />
    <path d="M-29 2c0-6 13-10 29-10S29-4 29 2v4C26 12 14 15 0 15S-25 12-29 6Z" fill="#bb8d63" />
    <ellipse cy="1.5" rx="29" ry="11" fill="#f0d1a3" stroke="#ffebc5" strokeWidth="1.3" />
    <path d="M-22 8 0-5 23 7M-29 2 0 10l28-8M0 10v3" fill="none" stroke="#c5936d" strokeWidth=".65" opacity=".65" />
    <path d="M-4 16q2.5-2 7 0l3 1.5q2.5 2.5-2 3.1l-7 0q-4-.7-1-4.6Zm4 7q3-1.5 7 .2l1.5 1q1.5 2.5-2 3l-6-.1q-3-.5-.5-4.1Z" fill="#edcfa0" stroke="#bf945e" strokeWidth=".55" />
    <path d="M-15 11Q0 16 15 11L18 14Q0 21-18 14Z" fill="#ffe3b7" stroke="#b47849"/>
    <Column x={-20} y={1} back /><Column x={19} y={-1} back />
    <path d="M-22-11q22-12 44 0" stroke="#925730" strokeWidth="2.5" fill="none" />
    <path d="M-20-11v7m6-10v8m6-10v8m8-9v8m8-8v8m7-6v8m5-6v7" stroke="#b47b42" strokeWidth="1.55" />
    <path d="M-23-5q23-12 46 0l-1 3Q0-11-22-2Z" fill="#d7954e" stroke="#966238" strokeWidth=".75" />
    <path d="M-19-5q3-2 5 0l1 2-5 1Z M13-6q2-3 5 0l1 2-5 1Z" fill="#618099" />
    <path d="M-5 1-8 7M5 1l3 5M0 2v5" stroke="#895833" strokeWidth="1.55" strokeLinecap="round" />
    <ellipse cy=".5" rx="9" ry="4" fill="#d9974d" stroke="#8d552f" strokeWidth=".8" /><ellipse cy="-.5" rx="8" ry="3.15" fill="#efb86f" />
    <path d="m-2-3 .7 2H2l.5-2Z" fill="#ccb79e" /><Blossom x={.4} y={-4.3} scale={.26} />
    <path d="M-25-26q3-9 8-9m41 9q-3-9-8-9" fill="none" stroke="#b07743" strokeWidth="2" strokeLinecap="round" />
    <Lantern x={-17} y={-14} /><Lantern x={2} y={-18} /><Lantern x={19} y={-14} />
    <Column x={-24} y={5} /><Column x={24} y={5} />
    <path d="M-33-35Q-20-47-2-58 12-46 33-35l-.4 3Q18-24 0-24q-19 0-33-8Z" fill={`url(#${id}-roof)`} stroke="#253958" strokeWidth="1" />
    <path d="M-19-44Q-10-39 0-39q11 0 19-5M-26-39Q-12-32 0-32q15 0 27-7M-14-43l-5 9m13-15-2 18m12-17 4 17m6-12 5 9"
      fill="none" stroke="#192f53" strokeWidth=".85" opacity=".73" />
    <path d="M-30-36Q-9-26 30-36M-22-42Q0-33 22-42M-13-49Q0-44 13-49" fill="none" stroke="#93b5df" strokeWidth="1.2"/>
    <path d="M-32-35L0-57 32-35M-14-29L0-57 14-29" fill="none" stroke="#a1682b" strokeWidth="3.7"/>
    <path d="M-32-36L0-58 32-36M-14-30L0-58 14-30" fill="none" stroke="#ffcf65" strokeWidth="2"/>
    <path d="M-10-54L0-60 10-54Q0-49-10-54Z" fill={`url(#${id}-gold)`} stroke="#ad6b26"/>
    <path d="M-33-35q13 7 33 7t33-7v2Q20-24 0-24t-33-8Z" fill="#edc59a" stroke="#ffedcb" strokeWidth="1" />
    <ellipse cy="-57" rx="7" ry="2.7" fill={`url(#${id}-gold)`} stroke="#c48e45" strokeWidth=".65" />
    <path d="M0-68q2.4 2.2 3.3 5.1Q5-59 0-59t-3.3-4Q-2.2-65.8 0-68Z" fill={`url(#${id}-gold)`} stroke="#b57b32" strokeWidth=".65" />
    <Vines x={-23} y={-35} scale={.86} /><Vines x={21} y={-31} scale={.78} />
    <Vines x={-25} y={6} scale={.55} /><Vines x={26} y={5} scale={.52} />
    {[-1,1].map(side=><g key={side} transform={`scale(${side} 1)`}>
      <path d="M11 12Q10 4 17 5Q22 1 26 10Q23 16 11 12" fill="#639633"/>
      <Blossom x={15} y={9} scale={.55}/><Blossom x={22} y={7} scale={.46} pale/>
      <Blossom x={27} y={-34} scale={.76}/>
    </g>)}
    <Lantern x={-33} y={11} standing /><Lantern x={32} y={9} standing />
    <Blossom x={-20} y={12} scale={.35} pale /><Blossom x={23} y={13} scale={.32} pale />
  </g>
}
