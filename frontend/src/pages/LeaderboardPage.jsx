import { useState } from 'react'
import { ChartBarIcon, ClockIcon, StarIcon, TrophyIcon, UsersThreeIcon } from '@phosphor-icons/react'
import { AccessMessage } from '../components/AccessMessage'
import { BrandRule, PointsSummary, StudyHeader } from '../components/StudyHeader'
import { useAuth } from '../state/AuthProvider'

const departments = {
  tech: { en: 'Tech', ar: 'التقنية', tone: 0 },
  media: { en: 'Media & Marketing', ar: 'الإعلام والتسويق', tone: 1 },
  pr: { en: 'PR & Activities', ar: 'العلاقات والأنشطة', tone: 2 },
  cme: { en: 'CM Experience', ar: 'تجربة الأعضاء', tone: 3 },
}

export function LeaderboardPage({ t, language, toggleLanguage }) {
  const { overview, error, refresh } = useAuth()
  const [period, setPeriod] = useState('weekly')
  const [kind, setKind] = useState('members')
  const departmentMode = kind === 'departments'
  const numbers = new Intl.NumberFormat(language)
  const members = new Map(overview?.members?.map(member => [member.publicId, member]))
  const rows = (overview?.standings?.[period]?.[kind] ?? []).flatMap(row => {
    const id = departmentMode ? row.code : row.publicId
    const member = members.get(id)
    if (!departmentMode && !member) return []
    const department = departments[departmentMode ? id : member.departmentCode]
    const name = departmentMode ? department?.[language] ?? id : member.name
    return [{ ...row, id, name, department, you: !departmentMode && id === overview.currentMemberId }]
  }).sort((a, b) => b.elapsedMs - a.elapsedMs || b.points - a.points || a.name.localeCompare(b.name, language))

  return <div className="timer-app">
    <StudyHeader t={t} language={language} toggleLanguage={toggleLanguage} />
    <main className="timer-workspace leaderboard-workspace">
      <div className="timer-intro workspace-heading">
        <div><BrandRule /><h1>{t.leaderboard}</h1><p>{t.leaderboardDescription}</p></div>
        <PointsSummary points={overview?.stats?.points} t={t} language={language} />
      </div>
      <section className="leaderboard-panel" aria-label={t.leaderboard}>
        <div className="leaderboard-toolbar">
          <div className="mode-switch" role="group" aria-label={t.rankingType}>
            <button type="button" aria-pressed={!departmentMode} onClick={() => setKind('members')}>
              <ChartBarIcon aria-hidden="true" />{t.people}
            </button>
            <button type="button" aria-pressed={departmentMode} onClick={() => setKind('departments')}>
              <UsersThreeIcon aria-hidden="true" />{t.departments}
            </button>
          </div>
          <div className="period-switch" role="group" aria-label={t.rankingPeriod}>
            {Object.entries(t.periods).map(([value, label]) => <button type="button" key={value}
              aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}
          </div>
        </div>
        <AccessMessage error={error} ready={Boolean(overview)} retry={() => refresh().catch(() => {})} t={t} />
        {overview && (rows.length ? <table className="leaderboard-table">
          <thead><tr>
            <th scope="col">{t.rank}</th>
            <th scope="col">{departmentMode ? t.department : t.member}</th>
            <th scope="col"><ClockIcon aria-hidden="true" />{t.studyTime}</th>
            <th scope="col"><StarIcon aria-hidden="true" />{t.studyPoints}</th>
          </tr></thead>
          <tbody>{rows.map((row, index) => <tr key={row.id} data-you={row.you}>
            <td><span className="rank-number" data-tone={index < 3 ? [2, 0, 1][index] : undefined}>
              {numbers.format(index + 1)}
            </span></td>
            <th scope="row"><div className="rank-member">
              <span className="rank-avatar" data-tone={row.department?.tone} aria-hidden="true">
                {Array.from(row.name.trim())[0]?.toLocaleUpperCase(language) ?? '–'}
              </span>
              <div><bdi>{row.name}</bdi>{row.you && <small>{t.you}</small>}</div>
            </div></th>
            <td>{duration(row.elapsedMs, numbers, t)}</td>
            <td className="rank-points">{numbers.format(row.points)}</td>
          </tr>)}</tbody>
        </table> : <div className="ranking-empty"><TrophyIcon aria-hidden="true" /><p>{t.noRankings}</p></div>)}
      </section>
    </main>
  </div>
}

function duration(milliseconds, numbers, t) {
  const minutes = Math.floor(milliseconds / 60000)
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (hours === 0 && minutes === 0 && milliseconds > 0) return `<${numbers.format(1)} ${t.shortMinute}`
  const minuteLabel = `${numbers.format(remainder)} ${t.shortMinute}`
  if (!hours) return minuteLabel
  return `${numbers.format(hours)} ${t.shortHour}${remainder ? ` ${minuteLabel}` : ''}`
}
