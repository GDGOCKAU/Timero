import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { pointsFor } from '../data/config'
import { useAuth } from './AuthProvider'
import { departmentStudyMinutes, studyPointsFromMinutes } from './worldLogic'
import { CURRENT_USER_ID, SEED_SESSIONS } from '../data/mockData'
import { exitFocusFullscreen, focusDeadline, requestFocusFullscreen, useFocusProtection } from './useFocusProtection'
import {
  crossedUnlocks,
  elapsedMs,
  leaderboardRows,
  activeElapsedMs,
  personalStats,
  remainingMs,
} from './studyLogic'

const STORAGE_KEY = 'gdg-kau-study-space-v2'
const StudyContext = createContext(null)

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function createId() {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function withCompletion(state, session, now) {
  const before = departmentStudyMinutes(state.sessions, session.departmentId)
  const nextSessions = [...state.sessions, session]
  const after = departmentStudyMinutes(nextSessions, session.departmentId)
  return {
    ...state,
    sessions: nextSessions,
    active: null,
    completion: session.status === 'completed' ? session : null,
    freshUnlocks: session.status === 'completed' ? crossedUnlocks(before, after).filter(id => id === session.departmentId) : [],
    celebratedAt: session.status === 'completed' ? now : state.celebratedAt,
  }
}

function sessionFromActive(active, now, status) {
  const elapsedMinutes = Math.max(0, elapsedMs(active, now) / 60000)
  const openEnded = Boolean(active.openEnded)
  const planned = openEnded ? elapsedMinutes : active.plannedMinutes
  const finalElapsed =
    status === 'completed' ? (openEnded || active.focusMode ? elapsedMinutes : planned) : elapsedMinutes
  const earnPoints = status === 'completed'
  const points = earnPoints
    ? openEnded || active.focusMode
      ? studyPointsFromMinutes(elapsedMinutes)
      : pointsFor(planned)
    : 0
  return {
    id: active.id,
    userId: active.userId ?? CURRENT_USER_ID,
    subject: active.subject,
    goal: active.goal,
    plannedMinutes: planned,
    elapsedMinutes: finalElapsed,
    points,
    departmentId: active.departmentId || 'tech',
    openEnded,
    status,
    interruptions: active.interruptions ?? 0,
    focusMode: Boolean(active.focusMode),
    endedAt: now,
  }
}

export function studyReducer(state, action) {
  switch (action.type) {
    case 'start': {
      if (state.active) return state
      const { minutes, subject, goal, focusMode, fullscreen, openEnded, departmentId, userId, now } = action
      const isOpen = openEnded !== false
      return {
        ...state,
        completion: null,
        freshUnlocks: [],
        active: {
          id: createId(),
          userId,
          subject: subject?.trim() ?? '',
          goal: goal?.trim() ?? '',
          openEnded: isOpen,
          plannedMinutes: isOpen ? 0 : minutes,
          durationMs: isOpen ? null : minutes * 60 * 1000,
          startedAt: now,
          accumulatedPauseMs: 0,
          pausedAt: null,
          focusMode: Boolean(focusMode),
          fullscreen: Boolean(fullscreen),
          interruptions: 0,
          markedInterrupted: false,
          awaitingResume: false,
          pauseReason: null,
          departmentId: departmentId || 'tech',
        },
      }
    }
    case 'pause': {
      if (!state.active || state.active.pausedAt) return state
      return {
        ...state,
        active: { ...state.active, pausedAt: action.now, pauseReason: 'manual', awaitingResume: false },
      }
    }
    case 'focus-auto-pause': {
      if (!state.active || state.active.pausedAt) return state
      const interruptions = (state.active.interruptions ?? 0) + 1
      if (action.id !== state.active.id) return state
      return {
        ...state,
        active: {
          ...state.active,
          pausedAt: action.now,
          pauseReason: 'visibility',
          awaitingResume: true,
          interruptions,
          focusDeadline: focusDeadline(action.now),
        },
      }
    }
    case 'resume': {
      if (!state.active?.pausedAt) return state
      if (state.active.focusDeadline && action.now >= state.active.focusDeadline) {
        return studyReducer(state, { ...action, type: 'focus-expire', id: state.active.id })
      }
      return {
        ...state,
        active: {
          ...state.active,
          accumulatedPauseMs: state.active.accumulatedPauseMs + (action.now - state.active.pausedAt),
          pausedAt: null,
          awaitingResume: false,
          focusDeadline: null,
          pauseReason: null,
        },
      }
    }
    case 'focus-return': {
      if (!state.active?.focusDeadline || action.id !== state.active.id) return state
      if (action.now >= state.active.focusDeadline) return studyReducer(state, { ...action, type: 'focus-expire' })
      return { ...state, active: { ...state.active, focusDeadline: null } }
    }
    case 'focus-expire': {
      if (!state.active?.focusDeadline || action.id !== state.active.id) return state
      return studyReducer(state, { type: 'complete-active', now: action.now })
    }
    case 'stop-study': {
      if (!state.active || state.active.userId !== action.userId) return state
      return studyReducer({ ...state, active: { ...state.active, openEnded: true } },
        { type: 'complete-active', now: action.now })
    }
    case 'complete-active': {
      if (!state.active) return state
      if (state.active.openEnded && elapsedMs(state.active, action.now) === 0) return { ...state, active: null }
      const status = state.active.markedInterrupted && !state.active.focusMode ? 'interrupted' : 'completed'
      const session = sessionFromActive(state.active, action.now, status)
      if (status === 'completed') {
        return withCompletion(state, session, action.now)
      }
      return {
        ...state,
        sessions: [...state.sessions, session],
        active: null,
        completion: null,
        freshUnlocks: [],
      }
    }
    case 'end-early': {
      if (!state.active) return state
      const status = state.active.markedInterrupted ? 'interrupted' : 'incomplete'
      const session = sessionFromActive(state.active, action.now, status)
      return {
        ...state,
        sessions: [...state.sessions, session],
        active: null,
        completion: null,
        freshUnlocks: [],
      }
    }
    case 'record-completed': {
      if (state.active) return state
      const session = {
        id: createId(),
        userId: action.userId,
        departmentId: action.departmentId,
        subject: action.subject || 'Prototype session',
        goal: action.goal || '',
        plannedMinutes: action.minutes,
        elapsedMinutes: action.minutes,
        points: pointsFor(action.minutes),
        status: 'completed',
        interruptions: 0,
        focusMode: false,
        endedAt: action.now,
      }
      return withCompletion(state, session, action.now)
    }
    case 'dismiss-completion':
      return { ...state, completion: null, freshUnlocks: [] }
    case 'clear-unlocks':
      return { ...state, freshUnlocks: [] }
    case 'reset':
      return {
        sessions: SEED_SESSIONS,
        active: null,
        completion: null,
        freshUnlocks: [],
        celebratedAt: 0,
      }
    default:
      return state
  }
}

function normalizeActive(active) {
  if (!active) return active
  return {
    interruptions: 0,
    markedInterrupted: false,
    awaitingResume: false,
    focusMode: false,
    userId: CURRENT_USER_ID,
    openEnded: true,
    pauseReason: null,
    ...active,
  }
}

function initialState() {
  const saved = loadSaved()
  const state = {
    sessions: [...SEED_SESSIONS, ...(saved?.userSessions ?? [])],
    active: normalizeActive(saved?.active ?? null),
    completion: null,
    freshUnlocks: [],
    celebratedAt: 0,
  }
  if (state.active?.focusMode) {
    const now = Date.now()
    if (state.active.focusDeadline || !state.active.pausedAt) {
      const pausedAt = state.active.pausedAt ?? saved?.savedAt ?? state.active.startedAt
      return studyReducer({ ...state, active: { ...state.active, pausedAt } }, { type: 'complete-active', now })
    }
  }
  if (state.active && !state.active.pausedAt && !state.active.openEnded && state.active.durationMs) {
    const now = Date.now()
    if (elapsedMs(state.active, now) >= state.active.durationMs) {
      return studyReducer(state, { type: 'complete-active', now })
    }
  }
  return state
}

export function StudyProvider({ children }) {
  const { profile, members } = useAuth()
  const userId = profile.userId
  const [state, dispatch] = useReducer(studyReducer, undefined, initialState)
  const [now, setNow] = useState(() => Date.now())
  const [fullscreenWarning, setFullscreenWarning] = useState(false)
  const activeRef = useRef(state.active)
  activeRef.current = state.active

  const dispatchStable = useCallback((action) => dispatch(action), [])

  useFocusProtection(state.active, dispatchStable, setFullscreenWarning)

  useEffect(() => {
    if (!state.active) {
      exitFocusFullscreen()
      setFullscreenWarning(false)
    }
  }, [state.active])

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])

  const focusCheckpoint = state.active?.focusMode && !state.active.pausedAt ? Math.floor(now / 1000) : null
  useEffect(() => {
    const userSessions = state.sessions.filter((session) => !String(session.id).startsWith('seed-'))
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        userSessions,
        active: state.active,
        savedAt: Date.now(),
      }),
    )
  }, [state.sessions, state.active, focusCheckpoint])

  useEffect(() => {
    if (!state.active || state.active.pausedAt || state.active.openEnded || !state.active.durationMs) return
    if (elapsedMs(state.active, now) >= state.active.durationMs) {
      dispatch({ type: 'complete-active', now })
    }
  }, [now, state.active])

  useEffect(() => {
    if (!state.freshUnlocks.length) return undefined
    const id = window.setTimeout(() => dispatch({ type: 'clear-unlocks' }), 8000)
    return () => window.clearTimeout(id)
  }, [state.celebratedAt, state.freshUnlocks.length])

  const api = useMemo(() => {
    const active = state.active?.userId === userId ? state.active : null
    return {
      currentUserId: userId,
      sessions: state.sessions,
      active,
      completion: state.completion?.userId === userId ? state.completion : null,
      freshUnlocks: state.freshUnlocks,
      fullscreenWarning,
      now,
      remainingMs: active ? remainingMs(active, now) : 0,
      elapsedMs: active ? activeElapsedMs(active, now) : 0,
      paused: Boolean(active?.pausedAt),
      focusMode: Boolean(active?.focusMode),
      awaitingFocusResume: Boolean(active?.awaitingResume),
      interruptions: active?.interruptions ?? 0,
      markedInterrupted: Boolean(active?.markedInterrupted),
      stats: personalStats(state.sessions, userId, now),
      leaderboard: (period) => leaderboardRows(state.sessions, period, now, members),
      history: state.sessions
        .filter((session) => session.userId === userId)
        .slice()
        .sort((a, b) => b.endedAt - a.endedAt),
      hasActiveSession: Boolean(state.active),
      startSession: async (payload = {}) => {
        dispatch({ type: 'start', ...payload, userId, departmentId: profile.departmentId, now: Date.now() })
        setNow(Date.now())
        if (payload.focusMode && payload.fullscreen) {
          await requestFocusFullscreen()
        }
      },
      pause: () => dispatch({ type: 'pause', now: Date.now() }),
      resume: async () => {
        dispatch({ type: 'resume', now: Date.now() })
        if (activeRef.current?.fullscreen) {
          await requestFocusFullscreen()
        }
        setFullscreenWarning(false)
      },
      endEarly: () => dispatch({ type: 'end-early', now: Date.now() }),
      completeSession: () => dispatch({ type: 'stop-study', userId, now: Date.now() }),
      recordCompleted: (minutes, subject, goal) =>
        dispatch({ type: 'record-completed', minutes, subject, goal, userId, departmentId: profile.departmentId, now: Date.now() }),
      dismissCompletion: () => dispatch({ type: 'dismiss-completion' }),
      dismissFullscreenWarning: () => setFullscreenWarning(false),
      reset: () => {
        localStorage.removeItem(STORAGE_KEY)
        dispatch({ type: 'reset' })
      },
    }
  }, [state, now, fullscreenWarning, userId, profile.departmentId, members])

  return <StudyContext.Provider value={api}>{children}</StudyContext.Provider>
}

export function useStudy() {
  const value = useContext(StudyContext)
  if (!value) throw new Error('useStudy must be used within StudyProvider')
  return value
}
