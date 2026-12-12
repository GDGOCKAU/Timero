import { useState } from 'react'
import { Link } from 'react-router-dom'
import { departmentById } from '../data/config'
import { objectById } from '../data/worldObjects'
import { useStudy } from '../state/StudyProvider'
import { formatDuration, formatStudyTime, inPeriod, personalStudyProgress } from '../state/studyLogic'
import { achievements, departmentRankings, personalStudyMinutes } from '../state/worldLogic'
import { MemberAvatar } from '../components/MemberAvatar'

const periods = [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['overall', 'All time']]
export function LeaderboardPage() {
  const study = useStudy()
  const [period, setPeriod] = useState('weekly')
  const [kind, setKind] = useState('individual')
  const departmentMode = kind === 'department'
  const rows = departmentMode ? departmentRankings(study.sessions.filter(s => inPeriod(s.endedAt, period, study.now))) : study.leaderboard(period)
  const allDepartments = departmentMode ? departmentRankings(study.sessions) : []
  return <main className="page">
    <header className="hero"><h1>Study Leaderboard</h1><p className="lede">Ranked by study time. Study points are separate from official club points.</p>
      <div className="department-world-selector">
        <label>Ranking <select value={kind} onChange={event => setKind(event.target.value)}>
          <option value="individual">Individual</option><option value="department">Department</option>
        </select></label>
        <label>Period <select value={period} onChange={event => setPeriod(event.target.value)}>
          {periods.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
      </div>
    </header>
    <section className="card panel rank-list">{rows.map((row, index) => {
      const current = row.id === study.currentUserId
      const total = departmentMode ? allDepartments.find(d => d.id === row.id) : null
      const minutes = total?.minutes ?? personalStudyMinutes(study.sessions, row.id)
      const progress = !departmentMode && personalStudyProgress(minutes)
      return <div className={`rank-row ${current ? 'you' : ''}`} key={row.id}>
        <span className="rank-no">{index + 1}</span>
        <MemberAvatar member={departmentMode ? { departmentId: row.id } : row}/>
        <div className="rank-name-wrap">
          <Link className="rank-name linkish" to={departmentMode ? `/study/department-worlds?department=${row.id}`
            : current ? '/study/personal-world' : `/study/personal-world/${encodeURIComponent(row.id)}`}>
            {current ? row.name + ' (you)' : row.name}
          </Link>
          <div className="rank-meta">{departmentMode
            ? <>{total.unlocked ? 'Building unlocked' : 'Building locked'} · {total.floors} {total.floors === 1 ? 'floor' : 'floors'}</>
            : <>{departmentById(row.departmentId)?.name} · Level {progress.level} · {formatStudyTime(progress.totalMinutes)} all time</>}</div>
          <div className="rank-meta">{[!departmentMode && objectById(row.titleId)?.name, ...achievements(minutes)].filter(Boolean).join(' · ')}</div>
        </div>
        <div className="rank-score"><strong>{formatDuration(row.minutes)}</strong><span>{row.points} study pts</span></div>
      </div>
    })}</section>
  </main>
}
