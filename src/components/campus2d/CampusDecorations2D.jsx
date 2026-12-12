import { Tree2D } from './Tree2D'
import { Bush2D, Garden2D } from './Garden2D'
import { Gazebo2D, PicnicArea2D, PondBridge2D, Playground2D } from './CampusLandmarks2D'
import { CampusStructure2D } from './ShopBuilding2D'
import { buildingDesign } from '../../data/buildingDesigns'
import { GdgMark } from '../GdgLogo'
import { campusObjectButton } from './campusObjectButton'

export function Bench2D({ x, y, onClick }) {
  return <g className="campus-env" transform={`translate(${x} ${y})`} {...campusObjectButton('Bench', onClick)}>
    <ellipse cy="9" rx="22" ry="6" fill="#30443d" opacity=".15"/>
    <path d="M-16 11v-23m32 23v-23" stroke="#655151" strokeWidth="2.5"/>
    <path d="M-18 -10h36v5h-36zM-18 -3h36v3h-36zM-18 1h36l4 6h-36z" fill="#c48858" stroke="#87583f"/>
  </g>
}
export function Fountain2D({ x, y, scale = 1, onClick }) {
  return <g className="campus-env" transform={`translate(${x} ${y}) scale(${scale})`} onClick={onClick}
    role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} aria-label={onClick ? 'Fountain' : undefined}
    onKeyDown={onClick ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick() } } : undefined}>
    <ellipse cy="10" rx="36" ry="15" fill="#665341" opacity=".26"/>
    <path d="M-34 3A34 14 0 0 0 34 3V10A34 14 0 0 1-34 10Z" fill="#d29965" stroke="#926242"/>
    <path d="M-29 11v6m11-2v6M0 17v6m18-8v6m11-10v6" stroke="#ffddac" strokeWidth="2"/>
    <ellipse cy="3" rx="35" ry="15" fill="#ffdfa3" stroke="#fff6dc" strokeWidth="2"/>
    <ellipse cy="3" rx="30" ry="11" className="campus-water" fill="#2ac2ef" stroke="#197bbb" strokeWidth="2"/>
    <ellipse className="pond-ripple" cy="4" rx="21" ry="6" fill="none" stroke="#d5fcff"/>
    <ellipse cy="3" rx="10" ry="4.5" fill="#c58e5e" stroke="#fff1d2" strokeWidth="2"/>
    <path d="M-8 2Q-2-6-6-15H6Q2-6 8 2Q0 6-8 2Z" fill="#ffe5b3" stroke="#b68456"/>
    <path d="M-2 1V-11" stroke="#fffcee" strokeWidth="2.5"/>
    <path d="M-13-16Q0 2 13-16Z" fill="#e4b47b" stroke="#ad7545"/>
    <ellipse cy="-16" rx="13" ry="5" fill="#3fcaf8" stroke="#fff1cf" strokeWidth="2.5"/>
    <path d="M-10-14Q-13-9-12 4M10-14Q14-10 13 3M0-15V-39" fill="none" stroke="#75dfff" strokeWidth="3"/>
    <g fill="#e2fdff" stroke="#50caff">{[[-6,-35],[1,-44],[6,-39],[-21,-22],[22,-22]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2"/>)}</g>
    <g className="fountain-spray" fill="none" stroke="#a8ebff" strokeWidth="2.5" strokeLinecap="round">
      <path d="M0-17Q-11-49-18 3M0-17Q11-49 18 3M0-17Q-20-39-25 4M0-17Q20-39 25 4M0-17Q-4-46 1-32"/>
    </g>
  </g>
}
export function Streetlight2D({ x, y, onClick }) {
  return <g className="campus-env" transform={`translate(${x} ${y})`} {...campusObjectButton('Streetlight', onClick)}>
    <ellipse rx="5" ry="2.6" fill="#454c56"/><path d="M0-1v-22" stroke="#51535a" strokeWidth="2.3"/>
    <path className="lamp-glow" d="M-5-29h10l-2 8h-6z" fill="#ffe5a2" stroke="#6a5757"/>
    <path d="M-6-29 0-34l6 5z" fill="#545460"/>
  </g>
}
export function PlacedItem2D({ x, y, type, floors = 1, showName = false, buildingScale = 1 }) {
  if (buildingDesign(type)) return <g transform={`translate(${x} ${y}) scale(.7)`}>
    <CampusStructure2D type={type} x={0} y={0} floors={floors} showName={showName} scale={buildingScale}/>
  </g>
  const props = { x, y }
  switch (type) {
    case 'large-tree': return <Tree2D {...props} size="lg"/>
    case 'tree': return <Tree2D {...props} size="sm"/>
    case 'cherry': return <Tree2D {...props} variant="cherry"/>
    case 'pine': return <Tree2D {...props} variant="pine"/>
    case 'bush': return <Bush2D {...props}/>
    case 'garden': return <Garden2D {...props}/>
    case 'fountain': return <Fountain2D {...props}/>
    case 'bench': return <Bench2D {...props}/>
    case 'lamp': return <Streetlight2D {...props}/>
    case 'pond': return <PondBridge2D {...props}/>
    case 'playground': return <Playground2D {...props}/>
    case 'gazebo': return <Gazebo2D {...props}/>
    case 'park': case 'botanical': return <g transform={`translate(${x} ${y}) scale(.75)`}>
      <Garden2D x={0} y={6}/><Tree2D x={-16} y={-4} variant={type === 'park' ? 'pine' : 'cherry'}/><Bench2D x={17} y={2}/>
    </g>
    case 'picnic': return <PicnicArea2D {...props}/>
    case 'statue': return <g transform={`translate(${x} ${y})`}><ellipse cy="5" rx="25" ry="10" fill="#aaa6a3"/><ellipse rx="25" ry="9" fill="#e8e5db"/><g transform="translate(-19 -23) scale(.44)"><GdgMark/></g></g>
    case 'path': return <g transform={`translate(${x} ${y})`}>
      <path d="M-44-6-17-20 44 6 17 21Z" fill="#965d39" stroke="#895538" strokeWidth="2"/>
      <path d="M-44-9-17-22 44 3 17 18Z" fill="#d9a873" stroke="#ffe7bf" strokeWidth="2"/>
      <g transform="matrix(1 .43 -1 .5 0 -2)">
        {[0,1,2].map(row=><g key={row} transform={`translate(-30 ${row*9-13.5})`}>
          {(row===1?[0,10,30,50]:[0,20,40]).map((x,i)=><rect key={x} x={x} y="0" width={row===1&&(i===0||i===3)?10:20}
            height="9" rx="1.6" fill={['#ffedc6','#f7d69e','#ffe1b7'][(row+i)%3]} stroke="#b88358" strokeWidth=".85"/>)}
        </g>)}
      </g>
      <path d="M-41 0q-7-6-6-10l6 5 3-7 1 8 5-2-4 6Zm77 14q-3-5-1-9l4 6 4-6-2 8Z" fill="#73ac38"/>
    </g>
    default: return null
  }
}
