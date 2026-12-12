import { campusObjectButton } from './campusObjectButton'

export function Garden2D({ x, y, onClick, flowers = 11 }) {
  return <g className="campus-env garden-2d" transform={`translate(${x} ${y})`} {...campusObjectButton('Flower garden', onClick)}>
    <ellipse cy="6" rx="31" ry="12" fill="#32472c" opacity=".24"/>
    <path d="M-30 0A30 12 0 0 0 30 0V5A30 12 0 0 1-30 5Z" fill="#bc7852" stroke="#854d34"/>
    <path d="M-24 7v5m10-2v5M0 12v5m14-7v5m10-8v5" stroke="#ffdaa0" strokeWidth="1.4"/>
    <ellipse rx="30" ry="12" fill="#ffdaa1" stroke="#fff3cc" strokeWidth="1.6"/>
    <ellipse cy="-1" rx="26" ry="10" fill="#38652c"/>
    {[-19,-10,0,10,19].map((cx,i)=><g key={cx} transform={`translate(${cx} ${5-Math.abs(cx)/4})`}>
      <path d="M0 1Q-9 1-8-8Q-2-8 0-3Q4-10 8-7Q6 1 0 1Z" fill={i%2?'#80bc34':'#589526'}/>
      <path d="M0 0L-5-5M1-1L5-5" stroke="#bcdb53" strokeWidth="1.5"/>
    </g>)}
    {[[0,-13],[-16,-7],[16,-7],[-9,-11],[9,-11],[-6,-3],[7,-3],[-21,-2],[21,-2],[-13,1],[14,1]]
      .slice(0,flowers).map(([px,py],i)=><g key={i} transform={`translate(${px} ${py}) scale(${i<3?1:.78})`}>
        <path d="M0 0V8M0 7Q-6 7-6 2Q-2 2 0 7Q2 2 6 2Q6 7 0 7" fill="#a8d847" stroke="#42742c"/>
        <g className="garden-bloom">
          <path d="M0-3C-6-11-10 0-4 0C-11 4-2 10 0 4C3 10 11 4 4 0C11-2 5-10 2-4Q3-9-2-8Q-5-7 0-3Z"
            fill={['#ff5b90','#fff4dd','#ffad28','#ef76c4','#ffefe0'][i%5]} stroke="#b45048" strokeWidth=".45"/>
          <circle r="2.4" fill="#ffca37" stroke="#fff4ad" strokeWidth=".8"/>
        </g>
      </g>)}
  </g>
}
export function Bush2D({ x, y, scale = 1, onClick }) {
  return <g className="campus-env" transform={`translate(${x} ${y}) scale(${scale})`} {...campusObjectButton('Flowering shrub', onClick)}>
    <ellipse rx="17" ry="6" fill="#325b39" opacity=".35"/>
    <path d="M-14 0Q-20-12-8-12Q1-22 7-12Q19-13 16-3Q11 5-14 0Z" fill="#4e8e45" stroke="#387245"/>
    <path d="M-11-6q3-8 10-6m2 4q6-5 11 0" stroke="#92c975" strokeWidth="3" strokeLinecap="round" fill="none"/>
  </g>
}

