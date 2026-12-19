import { useId } from 'react'
import { GdgMark } from '../GdgLogo'
import { CAMPUS_GROUND } from './campus2dLayout'
import { campusObjectButton } from './campusObjectButton'

export function CampusPlatform2D({ onLawnClick, onPathsClick, onPlazaClick }) {
  const id = useId()
  const grass = `${id}-grass`
  const paving = `${id}-paving`
  const ground = `${id}-ground`
  return (
    <>
      <defs>
        <linearGradient id={grass} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--grass-light, #c8edb2)" />
          <stop offset=".55" stopColor="var(--grass-mid, #8ed16f)" />
          <stop offset="1" stopColor="var(--grass-deep, #6fbd60)" />
        </linearGradient>
        <linearGradient id={paving} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--path-light, #fff8e9)" />
          <stop offset="1" stopColor="var(--path-deep, #e8dfcf)" />
        </linearGradient>
        <clipPath id={ground}><path d={CAMPUS_GROUND} /></clipPath>
      </defs>
      <path d="M54 500 800 950 1546 500v43l-746 450L54 543Z" fill="#c7c9c5" stroke="#adb2ae" strokeWidth="2" />
      <path d="M800 950 1546 500v43l-746 450Z" fill="#aeb7b2" />
      <path d={CAMPUS_GROUND} fill={`url(#${grass})`} className={onLawnClick ? 'campus-env' : undefined}
        {...campusObjectButton('Campus lawns', onLawnClick)} />
      <g clipPath={`url(#${ground})`}>
        <path d="M800 89 1484 500 800 911 116 500Z" fill="#a8dc8b" opacity=".24" pointerEvents="none" />
        <g className={onPathsClick ? 'campus-env' : undefined} {...campusObjectButton('Campus paths', onPathsClick)}>
          <path d="M800 239 1233 500 800 759 367 500Z" fill={`url(#${paving})`} stroke="#d9cdbb" strokeWidth="3" />
          {onPathsClick && <path d="M800 208v603M285 500h1030M545 416l514 222m-518 0 510-222"
            fill="none" stroke="transparent" strokeWidth="20" />}
          <path d="M800 208v603M285 500h1030M545 416l514 222m-518 0 510-222" fill="none"
            stroke="#d9cdbb" strokeWidth="3" strokeDasharray="6 8" opacity=".75" />
        </g>
        <g className={onPlazaClick ? 'campus-env' : undefined} {...campusObjectButton('Campus plaza', onPlazaClick)}>
          <ellipse cx="800" cy="500" rx="144" ry="73" fill="#efd5b5" stroke="#f8e8cc" strokeWidth="5" />
          <ellipse cx="800" cy="500" rx="112" ry="55" fill="none" stroke="#b78d73" strokeOpacity=".32" />
          {Array.from({ length: 14 }, (_, index) => {
            const angle = index * Math.PI / 7
            const dx = Math.cos(angle), dy = Math.sin(angle)
            return <path key={index} d={`M${800 + dx * 113} ${500 + dy * 55}L${800 + dx * 142} ${500 + dy * 71}`} stroke="#b78d73" opacity=".45" />
          })}
        </g>
      </g>
      <path d={CAMPUS_GROUND} fill="none" stroke="#f7f8f2" strokeWidth="11" strokeLinejoin="round" />
      <path d={CAMPUS_GROUND} fill="none" stroke="#8bbf70" strokeWidth="2" strokeLinejoin="round" />
    </>
  )
}

export function GdgCentralLandmark2D({ onClick }) {
  return (
    <g transform="translate(300 217)" className={onClick ? 'campus-env' : undefined}
      {...campusObjectButton('GDG monument', onClick)}>
      <ellipse cx="500" cy="292" rx="83" ry="34" fill="#637381" opacity=".17" />
      <path d="M420 278 L500 234 L580 278 L500 322Z" fill="#e8e7df" stroke="#d3d5d2" strokeWidth="2" />
      <ellipse cx="500" cy="266" rx="58" ry="28" fill="#f8fafc" stroke="#d8dde2" strokeWidth="3" />
      <g transform="translate(465 230) scale(.76)"><GdgMark /></g>
      <text x="500" y="340" textAnchor="middle" fontSize="12" fontWeight="800" fill="#64748b" letterSpacing="2">
        GDG KAU
      </text>
    </g>
  )
}
