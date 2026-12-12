import { DEPARTMENTS, pointsFor } from '../data/config'
import { MEMBERS } from '../data/mockData'

export function elapsedMs(session, now) {
  if (!session) return 0
  const held = session.pausedAt ? now - session.pausedAt : 0
  return Math.max(0, now - session.startedAt - session.accumulatedPauseMs - held)
}

export function remainingMs(session, now) {
  if (!session || session.openEnded || !session.durationMs) return 0
  return Math.max(0, session.durationMs - elapsedMs(session, now))
}

export function activeElapsedMs(session, now) {
  if (!session) return 0
  return elapsedMs(session, now)
}

export function communityMinutes(sessions) {
  return sessions.reduce(
    (sum, session) => (session.status === 'completed' ? sum + session.elapsedMinutes : sum),
    0,
  )
}

export function dateKey(timestamp) {
  const date = new Date(timestamp)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function startOfDay(timestamp) {
  const date = new Date(timestamp)
  date.setHours(0, 0, 0, 0)
  return date
}

function startOfWeek(timestamp) {
  const date = startOfDay(timestamp)
  date.setDate(date.getDate() - date.getDay())
  return date
}

export function inPeriod(timestamp, period, now) {
  const date = new Date(timestamp)
  if (period === 'daily') return dateKey(date) === dateKey(now)
  if (period === 'weekly') {
    const start = startOfWeek(now)
    const end = new Date(start)
    end.setDate(end.getDate() + 7)
    return date >= start && date < end
  }
  if (period === 'overall') return true
  const current = new Date(now)
  return date.getFullYear() === current.getFullYear() && date.getMonth() === current.getMonth()
}

export function buildingStates(totalMinutes) {
  return DEPARTMENTS.map((department) => {
    const targetMinutes = department.targetHours * 60
    return {
      ...department,
      currentMinutes: totalMinutes,
      targetMinutes,
      unlocked: totalMinutes + 0.001 >= targetMinutes,
      ratio: Math.min(1, totalMinutes / targetMinutes),
    }
  })
}

export function crossedUnlocks(beforeMinutes, afterMinutes) {
  return DEPARTMENTS.filter(
    (department) =>
      beforeMinutes < department.targetHours * 60 &&
      afterMinutes + 0.001 >= department.targetHours * 60,
  ).map((department) => department.id)
}

export function personalStats(sessions, userId, now) {
  const mine = sessions.filter((session) => session.userId === userId && session.status === 'completed')
  const todayKey = dateKey(now)
  const todayMinutes = mine
    .filter((session) => dateKey(session.endedAt) === todayKey)
    .reduce((sum, session) => sum + session.elapsedMinutes, 0)
  const totalMinutes = mine.reduce((sum, session) => sum + session.elapsedMinutes, 0)
  const points = mine.reduce((sum, session) => sum + session.points, 0)
  const days = new Set(mine.map((session) => dateKey(session.endedAt)))

  let cursor = startOfDay(now)
  if (!days.has(dateKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  let streak = 0
  while (days.has(dateKey(cursor.getTime()))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  return { todayMinutes, totalMinutes, points, streak }
}

export function personalStudyProgress(totalMinutes) {
  const minutesPerLevel = 15 * 60
  // Sessions are recorded in milliseconds and stored as fractional minutes.
  const totalMs = Math.round(Math.max(0, totalMinutes) * 60000)
  const levelMs = minutesPerLevel * 60000
  const level = Math.floor(totalMs / levelMs) + 1
  const progressMs = totalMs % levelMs
  const ratio = progressMs / levelMs
  return {
    level,
    totalMinutes: totalMs / 60000,
    minutesPerLevel,
    minutesIntoLevel: Math.floor(progressMs / 60000),
    remainingMinutes: Math.ceil((levelMs - progressMs) / 60000),
    ratio,
    percent: Math.min(99, Math.round(ratio * 100)),
  }
}

export function leaderboardRows(sessions, period, now, members = MEMBERS) {
  return members.map((member) => {
    const mine = sessions.filter(
      (session) =>
        session.userId === member.id &&
        session.status === 'completed' &&
        inPeriod(session.endedAt, period, now),
    )
    const minutes = mine.reduce((sum, session) => sum + session.elapsedMinutes, 0)
    const points = mine.reduce((sum, session) => sum + session.points, 0)
    return { ...member, minutes, points }
  }).sort((a, b) => b.minutes - a.minutes || b.points - a.points || a.name.localeCompare(b.name))
}

export function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function formatStopwatch(ms) {
  const seconds = Math.floor(Math.max(0, ms + 0.001) / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
}

export function formatDuration(minutes) {
  const whole = Math.max(0, Math.round(minutes))
  const hours = Math.floor(whole / 60)
  const mins = whole % 60
  if (hours <= 0) return `${mins} min`
  if (mins === 0) return `${hours} h`
  return `${hours} h ${mins} min`
}

export function formatStudyTime(minutes) {
  return formatDuration(Math.floor(minutes))
}

export function formatWhen(timestamp) {
  return new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function greetingFor(date) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export { pointsFor }
