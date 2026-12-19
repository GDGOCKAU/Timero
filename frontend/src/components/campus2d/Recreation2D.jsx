import { useId } from 'react'
import { Bush2D } from './Garden2D'

function Flower({ x, y, color }) {
  return <g transform={`translate(${x} ${y})`} fill={color}>
    <path d="M0-2C-4-8 4-8 2-2 8-5 9 2 3 2 6 7-1 9-1 3-7 8-9 0-3 0-8-4-2-8 0-2Z" />
    <circle r="1.7" fill="#ffd266" />
  </g>
}

function ShoreRock({ x, y, scale = 1 }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cy="2" rx="11" ry="4" fill="#446060" opacity=".25" />
    <path d="M-11 1-8-6-1-10 7-8 12-2 10 3 0 5-8 3Z" fill="#b4ada8" />
    <path d="m-11 1 3-7 7-4 8 2 3 4-8 3Z" fill="#dcd4ca" />
    <path d="m2-1 8-3 2 2-2 5L0 5Z" fill="#9b9696" />
  </g>
}

export function PondBridge2D({ x, y, onClick }) {
  const waterId = useId()
  return <g className="campus-env pond-bridge-2d" transform={`translate(${x} ${y})`}
    role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} aria-label={onClick ? 'Pond and bridge' : undefined}
    onClick={onClick} onKeyDown={onClick ? event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onClick()
      }
    } : undefined}>
    <defs>
      <linearGradient id={waterId} x2="20%" y2="100%">
        <stop stopColor="#267ebc" /><stop offset="1" stopColor="#55d4eb" />
      </linearGradient>
    </defs>
    <path d="M-47 15C-48 4-23-5-1-4 24-5 47 3 47 15c0 10-19 17-46 17-27 0-47-7-48-17Z" fill="#426640" opacity=".22" />
    <path d="M-45 13C-45 3-23-5-1-5c25 0 46 8 46 19S24 30-1 30c-24 0-44-6-44-17Z" fill="#76a956" />
    <path d="M-41 13C-42 4-23-3 0-3s41 8 41 17c0 8-17 15-41 15s-40-6-41-16Z" fill={`url(#${waterId})`} />
    <path d="M-34 14Q-29 8-20 7m-7 17q8 3 17 3m27-2q10-1 14-4" fill="none" stroke="#bdf5fb" strokeWidth="1.1" strokeLinecap="round" opacity=".65" />
    <ellipse className="pond-ripple" cx="1" cy="19" rx="13" ry="4" fill="none" stroke="#cef9ff" />
    <Bush2D x={-37} y={4} scale={.64} /><Bush2D x={38} y={7} scale={.61} />
    <path d="M-33-10V2m11-20v13m11-18v14M0-25v14m11-12v14m11-9v13m11-5V2"
      fill="none" stroke="#86502b" strokeWidth="2.3" strokeLinecap="round" />
    <path d="M-35-7Q0-41 35-7" fill="none" stroke="#784524" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M-35-8Q0-42 35-8" fill="none" stroke="#d99143" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M-39 9Q0-30 39 9l-3 5Q0-15-35 15Z" fill="#87512d" stroke="#714425" strokeWidth="1" />
    <path d="M-40 7Q0-29 40 7l-5 4Q0-21-35 12Z" fill="#e8ac62" stroke="#9d6335" strokeWidth="1.1" />
    <path d="M-31 0l4 5m5-10 3 5m6-9 2 5m11-7v5m13-3-2 5m11-1-3 5m12 0-4 5" fill="none" stroke="#b87d43" strokeWidth=".85" />
    <path d="M-33 10Q0-22 33 10" fill="none" stroke="#ffda88" strokeWidth="1.3"/>
    {[-32,-21,-10,0,10,21,32].map(dx=><g key={dx} transform={`translate(${dx} ${dx*dx*.013-4})`}>
      <path d="M0 0V-9" stroke="#774120" strokeWidth="2.7"/>
      <circle cy="-9" r="1.9" fill="#ffd370" stroke="#9a5421"/>
    </g>)}
    <path d="M-33 1Q0-27 33 1" fill="none" stroke="#91481d" strokeWidth="3"/>
    <path d="M-33 0Q0-28 33 0" fill="none" stroke="#ffbf64" strokeWidth="1.4"/>
    <path d="M-20 14q5 2 10 0M6 11q8 2 14 0M1 26l9-1" stroke="#c2faff" strokeWidth="1.5" fill="none"/>
    <ShoreRock x={-36} y={13} scale={.83} /><ShoreRock x={35} y={16} scale={.9} />
    <ShoreRock x={-25} y={22} scale={.48} /><ShoreRock x={25} y={24} scale={.52} />
    <path d="M2 18c-9-4-18 1-13 4 5 3 17 2 17-2l-7 1Zm13 5c12-5 19 1 12 3-6 2-12 1-12-3Z" fill="#6baf56" stroke="#498f48" strokeWidth=".65" />
    <path d="M5 16C6 11 20 12 18 17Q14 21 6 18L11 17Z" fill="#95cd3a" stroke="#427f3c"/>
    <path d="M-10 19Q-6 20-4 12Q0 16 3 15Q2 23-10 19Z" fill="#fd86ba" stroke="#d94d91"/>
    <Flower x={-3} y={16} color="#ffb2da"/>
    <g transform="translate(11 13) scale(.52)"><Flower x={0} y={0} color="#fff6dc"/></g>
  </g>
}

export function PicnicArea2D({ x, y }) {
  return <g className="campus-env picnic-area-2d" transform={`translate(${x} ${y})`}>
    <ellipse cy="9" rx="43" ry="13" fill="#476537" opacity=".23" />
    <Bush2D x={-33} y={4} scale={.73} /><Bush2D x={30} y={5} scale={.78} />
    <Flower x={-37} y={-4} color="#f78eaf" /><Flower x={-28} y={-7} color="#fff3ce" />
    <Flower x={30} y={-5} color="#fff3ce" /><Flower x={38} y={-1} color="#f78eaf" />
    <path d="M7-40v31" stroke="#835339" strokeWidth="2.8" />
    <path d="M-13-9-22 9m35-18 8 14m-20-6-7 18m29-20 8 14" fill="none" stroke="#875033" strokeWidth="3.8" strokeLinecap="round" />
    <path d="m-29 2 26-8 8 4-27 9-7-2Zm23 10 32-10 7 4-32 11-7-2Z" fill="#b9783b" />
    <path d="m-29 2 26-8 8 4-27 9Zm23 10 32-10 7 4-32 11Z" fill="#dfa359" stroke="#a96b34" strokeWidth=".65" />
    <path d="m-24-10 31-9 24 9v4L0 5l-24-11Z" fill="#a66a36" />
    <path d="m-24-10 31-9 24 9L0 1Z" fill="#e3ac66" stroke="#a96b34" strokeWidth=".75" />
    <path d="m-15-13 25 10m-15-13L20-6" fill="none" stroke="#b97a41" strokeWidth=".65" />
    <path d="m-8-15 7-2 24 9-8 3L2 9l-7-10 2-1-17-9Z" fill="#f5c0b1" />
    <path d="m-15-12 15 7m-10-9 16 6m-11-7L12-9m-20 1 8-4m-3 8 15-6M0 1l9-8M2 5l9-10" fill="none" stroke="#da776d" strokeWidth="1.2" opacity=".77" />
    <path d="M-23-34Q-12-48 7-52q18 4 31 18v4c-2 4-8 3-9 1-2 5-11 5-14 1-3 5-13 5-16 0-3 4-12 4-14-1-4 2-8 0-8-3Z"
      fill="#f1b332" stroke="#c98c25" strokeWidth=".8" />
    <path d="M-23-34Q-13-44 7-52c-10 6-15 13-22 20v3c-4 2-8 0-8-3Zm38 3q-1-12-8-21 15 6 22 20v3c-2 5-11 5-14 1Z" fill="#ffefc3" />
    <path d="M-15-33Q-5-46 7-52q6 10 8 20c-9 3-21 2-30-1Z" fill="#ffcf4c" />
    <path d="M29-32q-7-13-22-20 18 4 31 18Z" fill="#ffdc69" />
    <ellipse cx="7" cy="-52" rx="3.3" ry="1.35" fill="#ad6c34" />
  </g>
}
