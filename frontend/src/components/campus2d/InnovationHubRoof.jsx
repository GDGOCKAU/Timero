export function InnovationHubRoof({ blue, stone, symbol }) {
  return <g strokeLinejoin="round">
    {/* The dome sits inside the oval clerestory. Its right shoulder supports the dish. */}
    <ellipse cy="-7" rx="53" ry="17" fill="#1a5088" stroke="#c8eeff" strokeWidth="2"/>
    <path d="M-52-8Q0 20 52-8V-2Q0 27-52-2Z" fill="#5cc9f3" stroke="#185078" strokeWidth="1.3"/>
    {[-46,-36,-26,26,36,46].map(x =>
      <path key={x} d={`M${x} ${6 - x*x/193}v6`} stroke="#fff6df" strokeWidth="2"/>)}
    <g transform="translate(-6 -11)">
      <path d="M-41 0A41 36 0 0 1 41 0A41 11 0 0 1-41 0Z" fill={blue} stroke="#135487" strokeWidth="2"/>
      <path d="M-38-13Q0 2 38-13M-30-24Q0-13 30-24" fill="none" stroke="#0e5799" strokeWidth="2.5"/>
      <path d="M-38-14Q0 1 38-14M-30-25Q0-14 30-25" fill="none" stroke="#caf5ff" strokeWidth="1.45"/>
      <path d="M-28 8Q-26-25 0-36Q26-25 28 8M-11 11Q-10-26 0-36Q10-26 11 11"
        fill="none" stroke="#edfbff" strokeWidth="1.7"/>
      <path d="M-34-16Q-29-26-14-31L-22-24-27-14ZM-7-16L2-16-5-9Z" fill="#fff" opacity=".5"/>
      <path d="M-42 0A42 11 0 0 0 42 0V4A42 11 0 0 1-42 4Z" fill={stone} stroke="#406380"/>
      <path d="M-42 0A42 11 0 0 0 42 0" stroke="#fff9dd" fill="none" strokeWidth="2"/>
    </g>
    <path d="M-55-8Q-43 13 0 12Q43 13 55-8V-4Q42 17 0 16Q-42 17-55-4Z" fill={stone} stroke="#966646"/>
    <g transform="translate(42 -7)">
      <path d="M-7 1-5-3H4L7 0v2l-7 2-7-2Z" fill={stone} stroke="#87705f" strokeWidth=".85" />
      <path d="M-1 0-1.5-9l3-3 2 1-2 11Z" fill="#31547f" stroke="#a9c5df" strokeWidth=".9" />
      <g transform="translate(0 -10) rotate(-29) scale(1.15)">
        <path d="M-10-1Q0 9 10-1L8 3Q0 11-8 3Z" fill="#926bb2" />
        <ellipse cy="-1" rx="11" ry="5.7" fill="#f5e2f3" stroke="#77558d" strokeWidth="1.05" />
        <path d="M-8-2q5-3 12-2M0-1l7-7" fill="none" stroke="#ba8ec1" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="7" cy="-8" r="1.3" fill="#af72b5" />
      </g>
    </g>
    <path d="M-20 11V2A20 20 0 0 1 20 2V11Z" fill="#174986" stroke="#864d29" strokeWidth="4"/>
    <path d="M-20 11V2A20 20 0 0 1 20 2V11Z" fill="#1f67ae" stroke="#fff1cf" strokeWidth="2.6"/>
    <path d="M-16 7V2A16 16 0 0 1 16 2V7" fill="none" stroke="#79c5fc" strokeWidth="1.5"/>
    <g transform="translate(0 -2) scale(1.13)">{symbol}</g>
    <path d="M-19 9H19L23 12V15H-23V12Z" fill={stone} stroke="#a77650"/>
  </g>
}
