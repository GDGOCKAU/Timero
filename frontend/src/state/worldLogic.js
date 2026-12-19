import { DEPARTMENTS } from '../data/config'
import { DEVU_COMPLETE_HOURS, DEVU_STAGE_HOURS, FLOOR_HOURS, MAX_BUILDING_FLOORS, PERSONAL_DEVU_COLOR_HOURS, POINT_MINUTES } from '../data/worldObjects'
import { CURRENT_USER_ID, MEMBERS, memberById } from '../data/mockData'
import { personalStudyProgress } from './studyLogic'

export function departmentStudyMinutes(sessions, departmentId) {
  return sessions.reduce((sum, session) => {
    if (session.status !== 'completed') return sum
    const sessionDept =
      session.departmentId ?? MEMBERS.find((m) => m.id === session.userId)?.departmentId
    if (sessionDept !== departmentId) return sum
    return sum + session.elapsedMinutes
  }, 0)
}

export function departmentStudyHours(sessions, departmentId) {
  return departmentStudyMinutes(sessions, departmentId) / 60
}

export function buildingFloorsFromHours(hours) {
  return Math.min(MAX_BUILDING_FLOORS, Math.max(1, Math.floor(hours / FLOOR_HOURS) + 1))
}

export function constructionProgress(hours, unlockHours = 0, unlocked = hours >= unlockHours) {
  const constructionHours = unlocked ? Math.max(0, hours - unlockHours) : 0
  const floors = buildingFloorsFromHours(constructionHours)
  const maxed = floors === MAX_BUILDING_FLOORS
  const remaining = unlocked ? floors * FLOOR_HOURS - constructionHours : unlockHours - hours
  return {
    unlocked, constructionHours, floors, maxed,
    remaining: maxed ? 0 : Math.max(0, remaining),
    progress: maxed ? 1 : unlocked ? 1 - remaining / FLOOR_HOURS : Math.max(0, hours / unlockHours),
  }
}

export function devuStageFromHours(hours) {
  let stage = 0
  for (let i = 1; i < DEVU_STAGE_HOURS.length; i += 1) {
    if (hours >= DEVU_STAGE_HOURS[i]) stage = i
  }
  return stage
}

export function devuColorUnlock(hours, mode) {
  const target = mode === 'personal' ? PERSONAL_DEVU_COLOR_HOURS : DEVU_COMPLETE_HOURS
  return {
    target,
    unlocked: hours >= target,
    remaining: Math.max(0, target - hours),
  }
}

export function devuColorMix(hours) {
  const stage = devuStageFromHours(hours)
  const max = DEVU_STAGE_HOURS.length - 1
  return Math.min(1, stage / max)
}

export function devuProgressRatio(hours) {
  const stage = devuStageFromHours(hours)
  return Math.min(1, stage / (DEVU_STAGE_HOURS.length - 1))
}

export function departmentRankings(sessions) {
  return departmentRankingsFromTotals(DEPARTMENTS.map(dept => {
    const departmentSessions = sessions.filter(s => s.status === 'completed' &&
      (s.departmentId ?? memberById(s.userId)?.departmentId) === dept.id)
    return {
      id: dept.id,
      minutes: departmentStudyMinutes(sessions, dept.id),
      points: departmentSessions.reduce((sum, s) => sum + s.points, 0),
      participants: new Set(departmentSessions.map(s => s.userId)).size,
    }
  }))
}

export function departmentRankingsFromTotals(totals) {
  const byId = new Map(totals.map(row => [row.id, row]))
  return DEPARTMENTS.map(dept => {
    const total = byId.get(dept.id)
    const minutes = total?.minutes ?? 0
    const hours = minutes / 60
    return {
      ...dept, minutes,
      hours,
      points: total?.points ?? 0,
      ...constructionProgress(hours, dept.targetHours),
      devuStage: devuStageFromHours(hours),
      participantCount: total?.participants ?? 0,
    }
  }).sort((a, b) => b.hours - a.hours)
}

export function personalStudyMinutes(sessions, userId = CURRENT_USER_ID) {
  return sessions
    .filter((s) => s.userId === userId && s.status === 'completed')
    .reduce((sum, s) => sum + s.elapsedMinutes, 0)
}

export function personalDepartmentHours(sessions, userId, departmentId) {
  return (
    sessions
      .filter((s) => s.userId === userId && s.status === 'completed')
      .reduce((sum, s) => {
        const dept = s.departmentId ?? memberById(s.userId)?.departmentId
        if (dept !== departmentId) return sum
        return sum + s.elapsedMinutes
      }, 0) / 60
  )
}

export function personalCampusState(sessions, userId, departmentId) {
  return personalCampusFromMinutes(personalStudyMinutes(sessions, userId), userId,
    departmentId ?? memberById(userId)?.departmentId)
}

export function personalCampusFromMinutes(totalMinutes, userId, departmentId) {
  const studyProgress = personalStudyProgress(totalMinutes)
  const totalHours = totalMinutes / 60
  const homeDept = departmentId ?? 'tech'
  const departments = DEPARTMENTS.map((dept) => {
    const hours = dept.id === homeDept ? totalHours : 0
    return {
      ...dept,
      hours,
      minutes: hours * 60,
      ...constructionProgress(hours),
      devuStage: devuStageFromHours(hours),
      extraFloors: Math.max(0, buildingFloorsFromHours(hours) - 1),
    }
  })
  return { userId, totalHours, studyProgress, homeDept, departments }
}

export function achievements(minutes) {
  return [[1, 'First Hour'], [5, 'Regular Scholar'], [15, 'Campus Builder'], [30, 'World Architect']]
    .filter(([hours]) => minutes >= hours * 60).map(([, name]) => name)
}

export function studyPointsFromMinutes(minutes) {
  return Math.floor(Math.max(0, minutes) / POINT_MINUTES)
}
