import { useEffect, useRef, useState } from 'react'
import { DEVU_NEAR, BUILDING_LAYOUT } from './campus2dLayout'
import { DepartmentIcon } from './DepartmentBuilding2D'
import { CampusDevuArtwork } from './CampusDevuArtwork'
import { DevuHorns } from './DevuHorns'

export function DevuArt({ deptId = 'tech', accent = '#4285F4', stage = 4, accessory }) {
  return <>
    <ellipse cy="3" rx="22" ry="7" fill="#334346" opacity=".25"/>
    <path d="M-23 -3 0 -10 23 -3v6L0 11 -23 3Z" fill="#9a9894"/>
    <path d="M-23 -3 0 -10 23 -3 0 5Z" fill="#efe9dd" stroke="#cdc8bc"/>
    {stage > 0 && <g className={stage < 4 ? 'devu-unfinished' : 'devu-idle'}>
      <path d="M-14 -25h28l5 18 -17 1 -3-12 -3 12 -16-1Z" fill="#252b36" stroke="#454f5b" strokeWidth="2"/>
      <path d="M-19 -8q9-7 17 0v7h-19Zm21 0q9-7 17 0l2 7H2Z" fill={accent} stroke="#fff3e8" strokeWidth="2"/>
      <path d="M-16 -6h7M8 -6h7M-14 -19h5m18 0h5" stroke="#e9e7e0" strokeLinecap="round"/>
      {stage > 1 && <>
        <path d="M-10 -48q11-9 21 0 10 3 14 21l-8 4-4-10v11h-27v-11l-5 10-8-4q4-18 17-21Z" fill={accent} stroke="#28354b" strokeWidth="1.2"/>
        <ellipse cx="-22" cy="-24" rx="6" ry="7" fill="#4285F4"/><ellipse cx="22" cy="-24" rx="6" ry="7" fill="#FBBC04"/>
        <path d="M-8 -44l3 7m13-7-3 7M-7 -28h14" fill="none" stroke="#fff" strokeWidth="1.5"/>
        <g transform="translate(0 -36) scale(.35)"><DepartmentIcon type={BUILDING_LAYOUT[deptId].icon}/></g>
        {deptId === 'media' && <g transform="translate(9 -26)"><path d="M-19 -18 1 0" stroke="#373845" strokeWidth="3"/><rect width="13" height="8" x="-4" y="-4" rx="2" fill="#232b36"/><circle cx="4" r="3" fill="#91b4ca"/></g>}
        {deptId === 'pr' && <g transform="translate(-21 -34) rotate(-15)"><rect width="13" height="17" rx="1" fill="#a16840"/><path d="M2 4h9v11H2Z" fill="#fff"/><path d="M4 7h5m-5 4h5" stroke="#626876"/></g>}
        {deptId === 'heart' || deptId === 'cm' ? <path d="M14 -42q11 8 6 21m-6-3h12v11H14Z" stroke="#d3b794" strokeWidth="2" fill="#fff0d2"/> : null}
        {accessory === 'devu-scarf' && <path d="M-11 -45h22v5H6v12H2v-12h-13Z" fill="#f7a971"/>}
      </>}
      {stage > 2 && <>
        <DevuHorns />
        <path d="M-21 -62q-2-11 10-17 8-5 15-8 0 7 7 8 15 4 12 17-2 13-23 13-19 0-21-13Z" fill="#fff4e6" stroke="#cebbac" strokeWidth="1.4"/>
        {(deptId === 'media' || accessory === 'devu-hat') && <path d="M-21 -67q-1-15 16-15 16 0 25 16l10 4q0 6-8 4l-9-8q-18-7-34-1Z" fill="#EA4335" stroke="#a92732"/>}
        <g className={stage === 4 ? 'devu-eye' : undefined} fill="none" stroke="#20212b" strokeWidth="1.5">
          <path d="M-16 -64H0q0 10-8 10t-8-10ZM0 -64h16q0 10-8 10t-8-10Z"/>
          <path d="M-12 -64h5q0 7-2.5 7t-2.5-7Zm16 0h5q0 7-2.5 7T4-64Z" fill="#20212b"/>
        </g>
        <path d="M-3 -52h5m-15-15 4-2" stroke="#20212b" strokeLinecap="round"/>
        {deptId === 'tech' && <g fill="#26334c" stroke="#84b7fc" strokeWidth="2"><ellipse cx="-18" cy="-49" rx="5" ry="7"/><ellipse cx="18" cy="-49" rx="5" ry="7"/></g>}
      </>}
    </g>}
  </>
}

export function DevuCharacter2D({ deptId, name, unlocked, accent, onClick, x, y }) {
  const pos = DEVU_NEAR[deptId]
  const previous = useRef(unlocked)
  const [growing, setGrowing] = useState(false)
  useEffect(() => {
    const justUnlocked = unlocked && !previous.current
    previous.current = unlocked
    if (!justUnlocked) {
      setGrowing(false)
      return
    }
    setGrowing(true)
    const timer = setTimeout(() => setGrowing(false), 1100)
    return () => clearTimeout(timer)
  }, [unlocked])
  return <g transform={`translate(${x ?? pos.x} ${y ?? pos.y})`} className="campus-devu devu-2d" onClick={onClick}
    role={onClick ? 'button' : 'img'} tabIndex={onClick ? 0 : undefined}
    aria-label={`${name} Devu landmark, ${unlocked ? 'color unlocked' : 'color locked'}`}
    onKeyDown={onClick ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } } : undefined}>
    <ellipse cx="9" cy="2" rx="25" ry="7.5" fill="#314437" opacity=".12" />
    <ellipse cx="4" cy="1" rx="21" ry="4.8" fill="#27362f" opacity=".19" />
    <ellipse cx="-9" cy="0" rx="8" ry="2" fill="#1d3029" opacity=".25" />
    <ellipse cx="10" cy="0" rx="8" ry="2" fill="#1d3029" opacity=".25" />
    {growing && <ellipse className="campus-devu-unlock-ring" cy="1" rx="22" ry="8" fill="none" stroke={accent} strokeWidth="1.5" />}
    <g className={`campus-devu-color ${unlocked ? '' : 'campus-devu-color-locked'}`}>
      <CampusDevuArtwork departmentId={deptId} />
    </g>
  </g>
}
