import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useAuth } from './AuthProvider'
import { departmentIdFor } from './studySpaceApi'
import { crossedUnlocks } from './studyLogic'
import { departmentRankingsFromTotals } from './worldLogic'

const StudyContext = createContext(null)
const emptyStats = { todayMinutes: 0, totalMinutes: 0, points: 0, streak: 0 }

export function StudyProvider({ children }) {
  const { api, overview, refresh, members, profile, error: accessError } = useAuth()
  const [now, setNow] = useState(() => performance.now())
  const [working, setWorking] = useState(false)
  const [completion, setCompletion] = useState(null)
  const [freshUnlocks, setFreshUnlocks] = useState([])
  const [error, setError] = useState(null)
  const mutation = useRef(false)
  const active = overview?.active ?? null
  const running = active?.status === 'running'
  const remainingMs = active?.deadlineAt
    ? Math.max(0, Date.parse(active.deadlineAt) - Date.parse(overview.serverNow) - Math.max(0, now - overview.receivedAt))
    : active?.pausedRemainingMs ?? 0
  const due = running && remainingMs === 0
  const stats = overview ? {
    todayMinutes: overview.stats.todayMs / 60000, totalMinutes: overview.stats.totalMs / 60000,
    points: overview.stats.points, streak: overview.stats.streak,
  } : emptyStats

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(performance.now()), 250)
    return () => window.clearInterval(id)
  }, [running])

  useEffect(() => {
    if (!due) return
    const controller = new AbortController()
    const settle = () => {
      if (!mutation.current) void refresh(controller.signal).catch(() => {})
    }
    settle()
    const id = window.setInterval(settle, 1000)
    return () => {
      controller.abort()
      window.clearInterval(id)
    }
  }, [due, refresh])

  useEffect(() => {
    if (!freshUnlocks.length) return
    const id = window.setTimeout(() => setFreshUnlocks([]), 8000)
    return () => window.clearTimeout(id)
  }, [freshUnlocks])

  function departmentRankings(period = 'overall', data = overview) {
    return departmentRankingsFromTotals((data?.standings[period]?.departments ?? []).map(row => ({
      ...row, id: departmentIdFor(row.code), minutes: row.elapsedMs / 60000,
    })))
  }

  async function change(path, body) {
    if (mutation.current || !overview) return
    mutation.current = true
    setWorking(true)
    setError(null)
    try {
      const result = await api(path, { method: 'POST', body })
      setNow(performance.now())
      if (result?.status === 'saved') setCompletion({ elapsedMinutes: result.elapsedMs / 60000, points: result.points })
      else setCompletion(null)
      const next = await refresh()
      if (result?.status === 'saved') {
        const before = departmentRankings().find(row => row.id === profile.departmentId)?.minutes ?? 0
        const after = departmentRankings('overall', next).find(row => row.id === profile.departmentId)?.minutes ?? 0
        setFreshUnlocks(crossedUnlocks(before, after).filter(id => id === profile.departmentId))
      }
    } catch (failure) {
      setError(failure)
      await refresh().catch(() => {})
    } finally {
      mutation.current = false
      setWorking(false)
    }
  }

  const leaderboard = period => {
    const totals = new Map((overview?.standings[period]?.members ?? []).map(row => [row.publicId, row]))
    return members.map(member => {
      const row = totals.get(member.id)
      return { ...member, minutes: (row?.elapsedMs ?? 0) / 60000, points: row?.points ?? 0 }
    }).sort((a, b) => b.minutes - a.minutes || b.points - a.points || a.name.localeCompare(b.name))
  }
  return <StudyContext.Provider value={{
    currentUserId: profile.userId, active, working, ready: Boolean(overview),
    completion, freshUnlocks, stats, remainingMs, leaderboard, departmentRankings, error: error ?? accessError,
    startSession: seconds => change('/timer/start', { seconds }),
    changeSession: action => active && change(`/timer/${active.id}/${action}`),
  }}>{children}</StudyContext.Provider>
}

export function useStudy() {
  const value = useContext(StudyContext)
  if (!value) throw new Error('useStudy must be used within StudyProvider')
  return value
}
