import { CampusPlanter } from './CampusBuildingDetails'

// Front vertices are shared by the foundation, each floor and the roof slab.
// The two central vertices meet the entrance at y=12.
const sandstone = ['#d69e72', '#ffdfa9', '#fff0cf', '#f6c88b', '#b27656']
export const landmarkPlans = {
  'collaboration-hub': {
    front: [[-50,-9], [-39,4], [-18,12], [18,12], [39,4], [50,-9]],
    walls: sandstone, height: 37, entry: 1.09, glazing: [0,1,3,4], shadow: '#284977', roof: Terrace,
  },
  'leaderboard-arena': {
    front: [[-56,-7], [-49,2], [-35,8], [-17,12], [17,12], [35,8], [49,2], [56,-7]],
    walls: ['#be895e', ...sandstone, '#965547'], height: 32, entry: 1, glazing: [], shadow: '#493479', roof: Stadium,
  },
  'workshop-center': {
    front: [[-49,-10], [-27,-4], [-18,12], [18,12], [27,5], [49,-3]],
    walls: ['#bd7342','#7b5446','#ffe0a7','#b47547','#df9756'], height: 39, entry: 1.15,
    glazing: [1,3], shadow: '#654330', roof: Workshop,
  },
  'achievement-hall': {
    front: [[-51,-9], [-30,0], [-19,12], [19,12], [30,0], [51,-9]],
    walls: sandstone, height: 43, entry: 1.24, glazing: [], shadow: '#673178', roof: Crown,
  },
}

function Terrace({ palette }) {
  return <>
    <ellipse cy="-8" rx="47" ry="17" fill="#789632" stroke="#ffdfa2" strokeWidth="2"/>
    <path d="M-36-8 0-24 37-11 4 6Z" fill="#b37c45" stroke="#60462d"/>
    <path d="M-36-11 0-27 37-14 4 3Z" fill={palette.stone} stroke="#fff2c7"/>
    <path d="M-30-13V-31M0-24V-42M31-15V-33M3 0V-20" stroke="#804521" strokeWidth="4"/>
    <path d="M-31-13V-31M-1-24V-42M30-15V-33M2 0V-20" stroke="#ffc071" strokeWidth="1.25"/>
    <path d="M-35-33L0-47 36-34 3-18Z" fill="#ffcd8b" stroke="#874329" strokeWidth="1.4"/>
    <path d="M-35-33L3-18 36-34V-30L3-14-35-29Z" fill="#98532f" stroke="#662e1b"/>
    {[0,1,2,3,4,5].map(i => <path key={i} transform={`translate(${i*6.2} ${i*2.4})`}
      d="M-34-32L-1-46" stroke="#b16936" strokeWidth="2.5"/>)}
    <path d="M-29-20L3-8 31-21M-28-15L3-3 30-16" fill="none" stroke="#a9602b" strokeWidth="1.8"/>
    {[-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <CampusPlanter x={37} y={-9} scale={.88} flowers/>
      <CampusPlanter x={28} y={0} scale={.7}/>
      <CampusPlanter x={29} y={-30} scale={.65} flowers/>
      <CampusPlanter x={20} y={-26} scale={.44}/>
    </g>)}
  </>
}

function Stadium({ palette }) {
  return <>
    <path d="M-57-11A57 20 0 0 0 57-11V-5A57 20 0 0 1-57-5Z" fill={palette.stone} stroke="#855528"/>
    <ellipse cy="-11" rx="57" ry="20" fill="#9774d2" stroke="#ffe4a2" strokeWidth="2"/>
    <ellipse cy="-11" rx="50" ry="16" fill="#302354" stroke="#fff5ce" strokeWidth="1.8"/>
    <path d="M-49-11A49 16 0 0 1 49-11Q40 1 0 3Q-40 1-49-11Z" fill="#55408a"/>
    {[0,1,2].map(i => <path key={i} d={`M${-48+i*4} -10Q-42 ${-39+i*7} 0 ${-39+i*7}Q42 ${-39+i*7} ${48-i*4} -10`}
      transform="translate(0 -4) scale(1 .56)" fill="none" stroke={i===1?'#ffc854':'#d8beff'} strokeWidth="4" strokeDasharray="4 1"/>)}
    <ellipse cy="-6" rx="33" ry="9" fill="#56aa7d" stroke="#ffbf65" strokeWidth="2.7"/>
    <path d="M-25-6 0-12 25-6 0 0ZM0-12V0" fill="none" stroke="#fff8cf"/>
    <ellipse cy="-6" rx="6" ry="2.6" fill="none" stroke="white"/>
    <path d="M-55-11C-45 7 45 7 55-11C49 15-49 15-55-11Z" fill="#7250ac" stroke="#ffdf97" strokeWidth="1.5"/>
    {[-45,-33,33,45].map((x,i) => <g key={x} transform={`translate(${x} ${Math.abs(x)===45?-21:-26})`}>
      <path d="M0 0V-15" stroke="#71423a" strokeWidth="1.5"/>
      <path d="M0-15L10-12 0-8Z" fill={i%2?'#ff555e':'#ffc124'} stroke="#fff4c6"/>
    </g>)}
  </>
}

function Workshop({ palette }) {
  return <>
    <path d="M-47-11L-31-27 12-32 35-18 44-4 16 7-24-6Z" fill="#294465" stroke="#ffcd75" strokeWidth="2"/>
    <path d="M-46-12L-31-27 7-33-7-15Z" fill="#448bb6" stroke="#fff3c4" strokeWidth="1.5"/>
    <path d="M-39-20L0-24M-33-13L-19-29M-21-14L-7-31" fill="none" stroke="#bff2ff" strokeWidth="1.4"/>
    <path d="M-23-5Q-20-28 1-30L17-33Q34-33 39-10L17 4Z" fill="#39678d" stroke="#ffca70" strokeWidth="2"/>
    <path d="M-17-11Q-9-32 7-28Q21-24 22-7L32-12Q27-32 14-31L2-29" fill="#66b1d6" stroke="#c6eeff"/>
    <path d="M7-28Q21-24 22-7M18-24L26-27" fill="none" stroke="#284675" strokeWidth="2"/>
    <path d="M22-12L22-20 40-25 47-19V-11L30-6Z" fill="#855335" stroke="#ffbd46" strokeWidth="1.5"/>
    {[ [28,-16,25],[39,-18,15] ].map(([x,y,h]) => <g key={x} transform={`translate(${x} ${y})`}>
      <rect x="-5" y={-h} height={h} width="10" fill="#ec8a28" stroke="#80482e"/>
      <path d={`M-2-2V${-h}M-5-4H5`} stroke="#ffdf78" strokeWidth="2.4"/>
      <rect x="-6" y={-h-2} width="12" height="5" rx="1" fill={palette.stone} stroke="#955631"/>
      <ellipse cy={-h-1} rx="4.6" ry="1.3" fill="#53414a"/>
    </g>)}
    <path d="M-47-10L-27-5V0L-47-5Z" fill="#ffb53a" stroke="#fff0b9"/>
  </>
}

function Crown({ gold, violet }) {
  return <>
    <path d="M-42-9A42 14 0 0 0 42-9V-3A42 14 0 0 1-42-3Z" fill={gold} stroke="#934d2c"/>
    <path d="M-39-9A39 34 0 0 1 39-9A39 12 0 0 1-39-9Z" fill={violet} stroke="#ffce58" strokeWidth="3"/>
    <path d="M-38-9A38 12 0 0 0 38-9M0-43Q-23-38-25-1M0-43Q23-38 25-1M0-42V0"
      fill="none" stroke="#ffe39c" strokeWidth="1.8"/>
    <path d="M-29-27Q-24-35-13-38L-19-32Z" fill="#f3baff"/>
    <path d="M-8-42Q-8-46 0-54Q8-46 8-42Z" fill={gold} stroke="#ad6828"/>
    <ellipse cy="-42" rx="8" ry="2" fill="#ffdf6f" stroke="#c77d22"/>
    {[-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path d="M32-2V-16L38-23 44-16V-5Z" fill={gold} stroke="#b26922"/>
      <path d="M34-4V-14H42V-7Z" fill="#57248d"/>
    </g>)}
  </>
}

export function LandmarkRoof({ plan, palette, design, symbol, id }) {
  const Structure = plan.roof
  const arena = Structure === Stadium
  const hall = Structure === Crown
  const gold = `url(#${id}-gold)`
  const violet = `url(#${id}-violet)`
  return <g strokeLinejoin="round">
    <defs>
      <linearGradient id={`${id}-amber`} x2=".18" y2="1">
        <stop stopColor="#df7e29"/><stop offset=".4" stopColor="#ffdf58"/><stop offset=".74" stopColor="#fff29b"/><stop offset="1" stopColor="#f7ae34"/>
      </linearGradient>
      <linearGradient id={`${id}-gold`} x2=".25" y2="1">
        <stop stopColor="#fff7a7"/><stop offset=".5" stopColor="#ffbe24"/><stop offset="1" stopColor="#c66a1a"/>
      </linearGradient>
      <radialGradient id={`${id}-violet`} cx=".3" cy=".25" r=".75">
        <stop stopColor="#ce8be3"/><stop offset=".55" stopColor="#7843b0"/><stop offset="1" stopColor="#391664"/>
      </radialGradient>
    </defs>
    <Structure palette={palette} gold={gold} violet={violet}/>
    <g transform={arena ? 'translate(0 -31)' : 'translate(0 0)'}>
      {arena && <path d="M-12 5V-7H12V5" fill="none" stroke="#674376" strokeWidth="4"/>}
      <path d={arena ? 'M-18 2V-18H18V2Z' : 'M-19 11V4A19 19 0 0 1 19 4V11Z'}
        fill={hall ? violet : arena ? '#3e2d71' : design.color} stroke="#784225" strokeWidth="4"/>
      <path d={arena ? 'M-18 2V-18H18V2Z' : 'M-19 11V4A19 19 0 0 1 19 4V11Z'}
        fill="none" stroke={hall || arena ? gold : design.trim} strokeWidth="2.7"/>
      <g transform={arena ? 'translate(0 -8) scale(.83)' : 'translate(0 0) scale(1.08)'}>{symbol}</g>
      {!arena && <path d="M-20 10H20V14H-20Z" fill={hall ? gold : palette.stone} stroke="#8e5b3f"/>}
    </g>
  </g>
}

export function LandmarkFront({ plan }) {
  return [-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
    {plan.roof === Crown && <g transform="matrix(1 -.43 0 1 31 -36)">
      <path d="M0 0H16V26L8 21 0 26Z" fill="#612391" stroke="#ffce52" strokeWidth="1.6"/>
      <path d="M8 4L10 9H15L11 12 12 17 8 14 4 17 5 12 1 9H6Z" fill="#ffdd48"/>
    </g>}
    <CampusPlanter x={26} y={11} scale={.59} flowers/>
    <CampusPlanter x={plan.roof===Stadium?52:46} y={2} scale={.69}/>
  </g>)
}
