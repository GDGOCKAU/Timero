import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useAuth } from './AuthProvider'

const StudyContext = createContext(null)

export function StudyProvider({ children }) {
  const { api, overview, refresh, applySession, error: accessError } = useAuth()
  const [now, setNow] = useState(() => performance.now())
  const [working, setWorking] = useState(false)
  const [error, setError] = useState(null)
  const mutation = useRef(false)
  const active = overview?.active ?? null
  const running = active?.status === 'running'
  const activeBreak = active?.break
  const breakRunning = activeBreak?.status === 'running'
  const ticking = running || breakRunning
  function remaining(timer) {
    if (timer?.status !== 'running') return timer?.pausedRemainingMs ?? 0
    return Math.max(0, Date.parse(timer.deadlineAt) - Date.parse(overview.serverNow) - Math.max(0, now - overview.receivedAt))
  }
  const checkpointRemainingMs = running && active.checkpointAt
    ? Date.parse(active.deadlineAt) - Date.parse(active.checkpointAt) : 0
  const remainingMs = Math.max(remaining(active), checkpointRemainingMs)
  const breakRemainingMs = remaining(activeBreak)
  const checkpointDue = checkpointRemainingMs > 0 && remainingMs === checkpointRemainingMs
  const due = ticking && (checkpointDue || (running ? remainingMs : breakRemainingMs) === 0)

  useEffect(() => {
    if (!ticking) return
    const id = window.setInterval(() => setNow(performance.now()), 200)
    return () => window.clearInterval(id)
  }, [ticking])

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

  async function change(path, body) {
    if (mutation.current || !overview) return null
    mutation.current = true
    setWorking(true)
    setError(null)
    try {
      const session = await api(path, { method: 'POST', body })
      setNow(performance.now())
      applySession(session?.status === 'saved' ? null : session ?? null)
      void refresh().catch(() => {})
      return { session }
    } catch (failure) {
      setError(failure)
      await refresh().catch(() => {})
      return null
    } finally {
      mutation.current = false
      setWorking(false)
    }
  }

  async function retry() {
    setError(null)
    await refresh().catch(() => {})
  }

  return <StudyContext.Provider value={{
    memberId: overview?.currentMemberId, points: overview?.stats?.points, active, working, ready: Boolean(overview), remainingMs,
    breakRemainingMs, checkpointDue, error: accessError ?? error, retry,
    startSession: (seconds, mode) => change('/timer/start', mode === 'timer' ? { seconds } : { seconds, mode }),
    changeSession: action => active ? change(`/timer/${active.id}/${action}`) : null,
    changeBreak: action => activeBreak ? change(`/timer/${active.id}/break/${action}`) : null,
    changeCheckpoint: action => active?.checkpoint
      ? change(`/timer/${active.id}/checkpoint/${action}`, { elapsedMs: active.checkpoint.elapsedMs }) : null,
    continueCycle: () => activeBreak ? change(`/timer/${active.id}/continue`) : null,
  }}>{children}</StudyContext.Provider>
}

export function useStudy() {
  const value = useContext(StudyContext)
  if (!value) throw new Error('useStudy must be used within StudyProvider')
  return value
}
