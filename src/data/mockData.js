import { pointsFor } from './config'

export const CURRENT_USER_ID = 'you'

export const MEMBERS = [
  { id: 'you', name: 'You', greeting: 'You', handle: 'You', role: 'Member', departmentId: 'tech' },
  { id: 'maya', name: 'Maya Chen', greeting: 'MAYA', handle: 'Maya Chen', role: 'Member', departmentId: 'media' },
  { id: 'omar', name: 'Omar Hassan', greeting: 'OMAR', handle: 'Omar Hassan', role: 'Member', departmentId: 'tech' },
  { id: 'elena', name: 'Elena Park', greeting: 'ELENA', handle: 'Elena Park', role: 'Member', departmentId: 'pr' },
  { id: 'noah', name: 'Noah Williams', greeting: 'NOAH', handle: 'Noah Williams', role: 'Member', departmentId: 'cm' },
  { id: 'aisha', name: 'Aisha Rahman', greeting: 'AISHA', handle: 'Aisha Rahman', role: 'Member', departmentId: 'media' },
  { id: 'james', name: 'James Ortiz', greeting: 'JAMES', handle: 'James Ortiz', role: 'Member', departmentId: 'tech' },
  { id: 'priya', name: 'Priya Nair', greeting: 'PRIYA', handle: 'Priya Nair', role: 'Member', departmentId: 'cm' },
  { id: 'luca', name: 'Luca Fischer', greeting: 'LUCA', handle: 'Luca Fischer', role: 'Member', departmentId: 'pr' },
  { id: 'hannah', name: 'Hannah Kim', greeting: 'HANNAH', handle: 'Hannah Kim', role: 'Member', departmentId: 'tech' },
  { id: 'daniel', name: 'Daniel Okonkwo', greeting: 'DANIEL', handle: 'Daniel Okonkwo', role: 'Member', departmentId: 'media' },
  { id: 'sofia', name: 'Sofia Martinez', greeting: 'SOFIA', handle: 'Sofia Martinez', role: 'Member', departmentId: 'pr' },
  { id: 'alex', name: 'Alex Murray', greeting: 'ALEX', handle: 'Alex Murray', role: 'Member', departmentId: 'cm' },
  { id: 'yuki', name: 'Yuki Tanaka', greeting: 'YUKI', handle: 'Yuki Tanaka', role: 'Member', departmentId: 'tech' },
]

function completed(id, userId, minutes, year, month, day, hour, minute, subject, extra = {}) {
  return {
    id,
    userId,
    subject,
    goal: '',
    plannedMinutes: minutes,
    elapsedMinutes: minutes,
    points: pointsFor(minutes),
    status: 'completed',
    endedAt: new Date(year, month - 1, day, hour, minute).getTime(),
    ...extra,
  }
}

// Fictional semester study logs give Tech and Media a head start.

export const SEED_SESSIONS = [
  completed('seed-maya', 'maya', 120, 2026, 11, 27, 9, 0, 'Content planning'),
  completed('seed-omar', 'omar', 90, 2026, 11, 27, 11, 10, 'API notes'),
  completed('seed-aisha', 'aisha', 100, 2026, 11, 26, 14, 0, 'Design review'),
  completed('seed-james', 'james', 80, 2026, 11, 25, 10, 30, 'Algorithms'),
  completed('seed-elena', 'elena', 70, 2026, 11, 24, 16, 0, 'Event brief'),
  completed('seed-daniel', 'daniel', 60, 2026, 11, 22, 16, 45, 'Campaign edits'),
  completed('seed-hannah', 'hannah', 60, 2026, 11, 21, 18, 20, 'Frontend practice'),
  completed('seed-luca', 'luca', 20, 2026, 11, 19, 13, 15, 'Sponsor deck'),
  completed('seed-noah', 'noah', 180, 2026, 11, 20, 10, 0, 'Community onboarding', { departmentId: 'cm' }),
  completed('seed-priya', 'priya', 120, 2026, 11, 18, 15, 30, 'Member care', { departmentId: 'cm' }),
  completed('seed-tech-semester', 'omar', 3600, 2026, 11, 18, 15, 30, 'Earlier Tech study log', { points: 120 }),
  completed('seed-media-semester', 'maya', 1080, 2026, 11, 18, 15, 30, 'Earlier Media study log', { points: 36 }),
  completed('seed-you', 'you', 90, 2026, 11, 26, 20, 0, 'Focus sprint', { departmentId: 'tech' }),
]

export function memberById(id) {
  return MEMBERS.find((member) => member.id === id)
}

export function displayName(memberId) {
  return memberId === CURRENT_USER_ID ? 'You' : memberById(memberId)?.name ?? 'Member'
}