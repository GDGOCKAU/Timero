import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MemberAvatar } from '../components/MemberAvatar'
import { departmentById } from '../data/config'
import { useAuth } from '../state/AuthProvider'
import { useStudy } from '../state/StudyProvider'
import { formatStudyTime, personalStudyProgress } from '../state/studyLogic'
import { personalStudyMinutes } from '../state/worldLogic'

export function ExploreWorldsPicker() {
  const { members, profile } = useAuth()
  const { sessions } = useStudy()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const container = useRef(null)
  const trigger = useRef(null)
  const input = useRef(null)

  useEffect(() => {
    if (!open) return
    input.current?.focus()
    const dismissOutside = event => {
      if (!container.current?.contains(event.target)) setOpen(false)
    }
    const dismissEscape = event => {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('focusin', dismissOutside)
    document.addEventListener('keydown', dismissEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('focusin', dismissOutside)
      document.removeEventListener('keydown', dismissEscape)
    }
  }, [open])

  const query = search.trim().toLocaleLowerCase()
  const students = open ? members.filter(member => member.id !== profile.userId &&
    member.name.toLocaleLowerCase().includes(query)).sort((a, b) => a.name.localeCompare(b.name)) : []

  return <div className="study-explore" ref={container}>
    <button type="button" ref={trigger} className="study-explore-trigger"
      aria-expanded={open} aria-controls={open ? 'study-explore-picker' : undefined}
      onClick={() => { if (!open) setSearch(''); setOpen(!open) }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" />
      </svg>
      Explore Worlds <span aria-hidden="true" className="study-explore-chevron" />
    </button>
    {open && <section id="study-explore-picker" className="card study-explore-panel" aria-labelledby="study-explore-heading">
      <h2 id="study-explore-heading">Explore student worlds</h2>
      <input ref={input} type="search" aria-label="Search for a student" placeholder="Search for a student..."
        value={search} onChange={event => setSearch(event.target.value)} />
      {students.length === 0 ? <p role="status" className="notice">No matching students.</p> :
        <ul className="study-explore-list">
          {students.map(member => {
            const dept = departmentById(member.departmentId)
            const progress = personalStudyProgress(personalStudyMinutes(sessions, member.id))
            return <li key={member.id}><Link to={`/study/personal-world/${encodeURIComponent(member.id)}`} onClick={() => setOpen(false)}>
              <MemberAvatar member={member} />
              <span className="study-explore-student">
                <strong>{member.name}</strong>
                <span className="study-explore-dept" style={{ '--department-accent': dept?.accent }}>{dept?.name}</span>
                <span>Level {progress.level} · {formatStudyTime(progress.totalMinutes)} studied</span>
              </span>
              <span aria-hidden="true" className="study-explore-arrow">›</span>
            </Link></li>
          })}
        </ul>}
    </section>}
  </div>
}
