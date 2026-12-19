import { campusObjectButton } from './campusObjectButton'
export { Gazebo2D } from './Gazebo2D'
export { PondBridge2D, PicnicArea2D } from './Recreation2D'

export function Playground2D({ x, y, onClick }) {
  return <g className="campus-env playground-2d" transform={`translate(${x} ${y})`}
    {...campusObjectButton('Swings and slide', onClick)}>
    <ellipse cy="19" rx="46" ry="17" fill="#82733e" opacity=".3"/>
    <ellipse cy="16" rx="46" ry="17" fill="#ffda92" stroke="#f6f2bd" strokeWidth="2"/>
    <path d="M-39 20Q-15 34 34 24" stroke="#efb260" fill="none" strokeWidth="2"/>
    <g transform="translate(-16 -15) skewY(-6)">
      {[-18,18].map(dx=><g key={dx} transform={`translate(${dx} 0)`}>
        <path d="M-6 34L0 0 6 37M-3 22H3" stroke="#165187" strokeWidth="3.2" fill="none"/>
        <path d="M0 2L6 36" stroke="#4ab5eb" strokeWidth="2"/>
        <path d="M-6 31V35M6 34V38" stroke="#e15531" strokeWidth="4"/>
      </g>)}
      <rect x="-22" y="-3" width="44" height="5" rx="2.5" fill="#2367b7"/>
      <path d="M-20-2H20" stroke="#85d9ff" strokeWidth="1.4"/>
      {[-8,8].map(center=><g key={center} transform={`translate(${center} 1)`}>
        <g className="swing-motion" style={{animationDelay: center>0?'-1s':'0s'}}>
          <path d="M-4 0V23M4 0V23" stroke="#684734" strokeWidth="1.45"/>
          <path d="M-6 23H5L7 26H-5Z" fill={center>0?'#ef4a31':'#ffc122'} stroke="#a45029"/>
        </g>
        <circle cx="-4" r="1.75" fill="#ffcf55"/><circle cx="4" r="1.75" fill="#ffcf55"/>
      </g>)}
    </g>
    <path d="M11 23V-10Q11-18 21-14V19M11-6H21M11 2H21M11 10H21M11 18H21" fill="none" stroke="#13885b" strokeWidth="3"/>
    <path d="M18-10L25-15C35-14 30 5 47 10L41 18C21 14 30-7 18-10Z" fill="#ffcb39" stroke="#e36617" strokeWidth="2"/>
    <path d="M25-15C35-14 30 5 47 10M18-10C30-7 21 14 41 18" fill="none" stroke="#df3925" strokeWidth="3.6" strokeLinecap="round"/>
    <path d="M21-12C31-10 26 8 43 14" fill="none" stroke="#fff49d" strokeWidth="1.8"/>
  </g>
}
