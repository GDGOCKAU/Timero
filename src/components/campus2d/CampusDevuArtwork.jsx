import { useId } from 'react'
import { DevuHorns } from './DevuHorns'

const outfits = {
  tech: { top: '#3c91fa', middle: '#1d62c5', shade: '#173a7a', shoes: '#2980e6', mark: 'M-3-2-6 0l3 2m6-4 3 2-3 2M1-4l-2 8' },
  media: { top: '#fa6c60', middle: '#ce3933', shade: '#842827', shoes: '#d63b36', mark: 'M-4-2h2l1-1h3l1 1h1v5h-8Zm6 2a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z' },
  pr: { top: '#ffe179', middle: '#eda917', shade: '#995c08', shoes: '#f3b51d', mark: 'M-4-1h2l5-2v6l-5-2h-2Zm2 2 1 3m6-5v2' },
  cm: { top: '#61c781', middle: '#248a51', shade: '#155236', shoes: '#18874c', mark: 'M0 4C-12-3-4-7 0-3 4-7 12-3 0 4Z' },
}

function Shoes({ paint, shade }) {
  return <g>
    {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path d="M3 -10q6-3 12-1l3 5q2 3 1 5-8 3-17 0l-.3-3Z" fill={paint} stroke={shade} strokeWidth=".65" />
      <path d="M2-3q7 2 17 0l.3 2.1Q11 2 2 0Z" fill="#f4f0e7" />
      <path d="M5-8q4-1 8 0m-8 2q5-1 9 0m-8 2q5-1 9 0" fill="none" stroke="#f7f1e6" strokeWidth=".9" strokeLinecap="round" />
    </g>)}
  </g>
}

function OutfitDetails({ departmentId }) {
  if (departmentId === 'tech') return <>
    <path d="M-13-48q-9 1-9 14v9q2 5 8 2l5-9Z" fill="#33384a" stroke="#222a39" />
    <path d="M-17-43q-3 8 0 14m2-16 5 11" fill="none" stroke="#5398dd" strokeWidth="1.4" />
    <path d="M12-27h4v13h-4Z" fill="#30445b" stroke="#8ebfec" strokeWidth=".7" />
    <path d="M13-24h2m-2 3h2m-2 4h2" stroke="#a5d5ff" strokeWidth=".7" />
  </>
  return null
}

function Accessories({ departmentId }) {
  if (departmentId === 'tech') return <>
    <path d="M-9.5-47.2C-6.9-43.5-3.8-43 0-43S6.9-43.5 9.5-47.2"
      fill="none" stroke="#172638" strokeWidth="2.9" strokeLinecap="round" />
    <path d="M-5.6-44.1q5.6 1.9 11.2 0" fill="none" stroke="#4a617b" strokeWidth=".65" />
    {[-1, 1].map(side => {
      const right = side === 1
      return <g key={side} transform={`scale(${side} 1)`}>
        <path d="M6-43.5q1.2-2.7 3.2-4.3l2 2.2-3.7 3.1Z" fill="#344d69" stroke="#142338" strokeWidth=".75" />
        <g transform="translate(10.9 -44.9) rotate(14)">
          <ellipse rx="3.9" ry="5.4" fill="#17273d" stroke="#101a2e" strokeWidth=".65" />
          <ellipse cx="1.3" cy="-.2" rx="2.9" ry="4.65"
            fill={right ? '#cddff3' : '#3a79c7'} stroke="#223e60" strokeWidth=".55" />
          <ellipse cx="2.1" cy="-.2" rx="1.65" ry="3.45" fill={right ? '#427fce' : '#225085'} />
          <path d="M1.4-3.4q1.4.5 1.8 2" fill="none" stroke="#a9d3ff" strokeWidth=".65" strokeLinecap="round" />
        </g>
      </g>
    })}
  </>
  if (departmentId === 'media') return <>
    <path d="M-11-49 10-29" stroke="#352d39" strokeWidth="2.7" opacity=".95" />
    <g transform="translate(9 -30) rotate(-8)">
      <rect x="-6.5" y="-4.9" width="12" height="9" rx="1.7" fill="#373c45" stroke="#26212a" strokeWidth=".7" />
      <path d="M-5-4.7v-2h4l1 2" fill="#575e6c" />
      <circle cx="1.5" r="4.1" fill="#9da9b5" stroke="#141b2a" strokeWidth="1.1" />
      <circle cx="1.6" cy=".3" r="2.6" fill="#22334d" />
      <circle cx=".7" cy="-.8" r=".7" fill="#a6d0eb" />
    </g>
  </>
  if (departmentId === 'pr') return <>
    <path d="M-7-48 0-36l7-12" fill="none" stroke="#513b25" strokeWidth="1.3" />
    <rect x="-2.7" y="-37.8" width="5.4" height="7" rx=".6" fill="#fff4d9" stroke="#cda768" strokeWidth=".7" />
    <path d="M-1.3-34.8h2.6" stroke="#bca680" />
    <g transform="translate(-14 -34) rotate(-19)">
      <rect x="-5.5" y="-7.4" width="11" height="14.8" rx="1" fill="#a37153" stroke="#5b4336" strokeWidth=".85" />
      <path d="M-4-5.7h8V6h-8Z" fill="#fff8e8" />
      <rect x="-2.5" y="-8.5" width="5" height="2.8" rx=".7" fill="#67646a" />
      <path d="m-3-2 1 1 1.6-2m-2.6 5 1 1 1.6-2M1-1.5h2m-2 4h2" stroke="#716960" strokeWidth=".7" fill="none" />
    </g>
  </>
  return <>
    <path d="M12-49q6 8 5 18" fill="none" stroke="#ead9b8" strokeWidth="2.3" />
    <g transform="translate(16 -30) rotate(-8)">
      <path d="M-5-6H6L7 5q-4 4-11 1Z" fill="#f4e5c5" stroke="#b79a76" strokeWidth=".75" />
      <path d="m-1 0 2-2" stroke="#ea4335" strokeWidth="1.4" strokeLinecap="round" />
      <path d="m-1 0 2 2" stroke="#4285f4" strokeWidth="1.4" strokeLinecap="round" />
      <path d="m5 0-2-2" stroke="#34a853" strokeWidth="1.4" strokeLinecap="round" />
      <path d="m5 0-2 2" stroke="#fbbc04" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  </>
}

export function CampusDevuArtwork({ departmentId }) {
  const id = useId()
  const palette = outfits[departmentId]
  const fill = name => `url(#${id}-${name})`
  return <g className={`world-devu-art world-devu-${departmentId}`} aria-hidden="true">
    <defs>
      <radialGradient id={`${id}-head`} cx="39%" cy="28%" r="73%">
        <stop offset="0" stopColor="#fffdf6" /><stop offset=".66" stopColor="#f6ede1" /><stop offset="1" stopColor="#cbb4a1" />
      </radialGradient>
      <linearGradient id={`${id}-fabric`} x1="0%" y1="0%" x2="85%" y2="100%">
        <stop offset="0" stopColor={palette.top} /><stop offset=".5" stopColor={palette.middle} /><stop offset="1" stopColor={palette.shade} />
      </linearGradient>
      <linearGradient id={`${id}-pants`} x1="0%" y1="0%" x2="90%" y2="100%">
        <stop offset="0" stopColor="#4e515e" /><stop offset="1" stopColor="#252935" />
      </linearGradient>
      <linearGradient id={`${id}-glove`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0" stopColor="#6eb5ff" /><stop offset="1" stopColor="#1365d1" />
      </linearGradient>
    </defs>
    <OutfitDetails departmentId={departmentId} />
    <Shoes paint={palette.shoes} shade={palette.shade} />
    <path d="M-12-30q12 4 24 0l3 18-2 3-9 1-3-5-1-6-2 6-2 5-10-2-2-3Z"
      fill={fill('pants')} stroke="#252b37" strokeWidth="1" strokeLinejoin="round" />
    <path d="M-12-23l6 1-.6 6-6-1Zm19 1 6-1 1 6-6 1Z" fill="#535766" stroke="#303541" strokeWidth=".65" />
    <g className="campus-devu-body">
      <path d="M-9-50q9-6 18 0 10 4 12 14l-6 3-3-7 2 11q-13 6-28 0l2-11-3 7-6-3q3-12 12-14Z"
        fill={fill('fabric')} stroke={palette.shade} strokeWidth=".95" strokeLinejoin="round" />
      <path d="M-19-37q-4 4-2 8l5 2 3-4-1-5Zm37 0q4 3 3 8l-5 3-4-4 1-6Z"
        fill={fill('head')} stroke="#bba28e" strokeWidth=".65" />
      <path d="M-17-33q-5-.6-6 4-1 5 4 7 4 1 6-4 2-5-4-7Z" fill={fill('glove')} stroke="#245690" strokeWidth=".65" />
      <path d="M17-32q4-1 5 3l1 4q0 4-4 4-5-1-5-5l-1-2q-1-4 4-4Z" fill="#efbb32" stroke="#bc8321" strokeWidth=".75" />
      <path d="M-10-49q4 6 10 6t10-6l-5 1-5 3-5-3Z" fill={palette.shade} stroke={palette.top} strokeWidth=".8" />
      {departmentId !== 'tech' && <path d="M-4-45l1 7m7-7-1 7" stroke="#fff3da" strokeWidth=".8" strokeLinecap="round" />}
      <path d="M-7-34h14l2 4q-8 2-18 0Z" fill={palette.shade} opacity=".38" />
      {departmentId === 'pr' && <path d="M0-43v16m-10-3h3m14 0h3" stroke="#fff5d0" strokeWidth=".8" />}
      {departmentId === 'cm' && <path d="M-13-30h26l-.5 1.8q-13 4-25 0Z" fill="#e9ecdb" />}
      <path d={palette.mark} transform={`translate(${departmentId === 'media' || departmentId === 'pr' ? 5 : 0} -39) scale(.85)`}
        fill={departmentId === 'cm' ? '#fff6e5' : 'none'} stroke="#fff6e5" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
      <g className="campus-devu-head">
        <DevuHorns />
        {departmentId === 'media' && <g>
          <path d="M12-74.5c5.7 1.1 10.9 5.2 14 10.2 3 4 4.1 7.8 1.9 9.6-2.5 2-6.7 1.1-10.9-1.5l-7.1-9.2Z"
            fill="#a72c30" stroke="#87232a" strokeWidth=".9" />
          <path d="M18-68q7 .9 10 9" fill="none" stroke="#db4e44" strokeWidth=".85" strokeLinecap="round" />
        </g>}
        <path d={departmentId === 'media'
          ? 'M-20-63c-.3-8.5 7-14 16-15 9.6-1 19 2.7 23 10.6 1.4 2.7 2 4.9 2 6.8C21-52 12.1-47 0-47c-11.6 0-20-5.1-20-16Z'
          : 'M-20-63q-1-9 7-15 4-4 11-5 4-1 7-3 2 2-1 5 0 2 7 4 10 5 10 15 0 13-21 15-18 0-20-13Z'}
          fill={fill('head')} stroke="#c4ae9e" strokeWidth=".9" />
        {departmentId === 'media' && <g>
          <path d="M-20.5-67.6c.2-6.1 2.9-11 7.9-14.5 4-2.9 9.3-4.1 14.9-3.2C12.5-84 20-76.6 21.2-65.3c-4.7-4.4-10.4-7.3-17.8-8.7-9-1.8-17.1.5-23.9 6.4Z"
            fill={fill('fabric')} stroke="#9b2b2d" strokeWidth=".9" strokeLinejoin="round" />
          <path d="M-9.9-77.5q1.8-4.9 6.1-4.9 4.8.1 6.3 4.3l-1.1 1.2-10.4.4Z"
            fill="#602a31" stroke="#b53332" strokeWidth=".7" />
          <path d="M-9.2-77.5q5-1.4 10.9-.5" fill="none" stroke="#ffb09a" strokeWidth="1.15" strokeLinecap="round" />
          <path d="M-20.1-68.4c8.3-6.1 16.3-7.4 24-5.9 7.7 1.7 12.8 4.3 17 8.8"
            fill="none" stroke="#9b2b2d" strokeWidth="1.45" strokeLinecap="round" />
        </g>}
        <path d="M-12-68q2.5-3 5-2.5m4 13H-.3" fill="none" stroke="#282632" strokeWidth=".95" strokeLinecap="round" />
        <g className="campus-devu-eyes">
          <path d="M-15.5-64H-.3q-.1 7.8-8 7.8-7.1-.1-7.2-7.8Zm16 0h15q0 7.8-7.3 7.8-7.7-.1-7.7-7.8Z"
            fill="#fffcf3" stroke="#23232b" strokeWidth=".85" />
          <path d="M-12.5-64h4.8q0 5.5-2.4 5.5-2.4 0-2.4-5.5Zm15.5 0h5q0 5.5-2.5 5.5T3-64Z" fill="#24232b" />
        </g>
        <path d="M-3-54h3.6" stroke="#2f2b34" strokeWidth=".9" strokeLinecap="round" />
      </g>
      <Accessories departmentId={departmentId} />
    </g>
  </g>
}
