import { useEffect, useState } from 'react'
import { focusModes, readTimerSetting, writeTimerSetting } from './timerSettings'

const breakChangeEvent = 'timero:break-change'

export function useStudyBreak(key, { sessionId = null, mode = null, minutes = focusModes.pomodoro.rest, standalone = false } = {}) {
  const [rest, setRest] = useState(() => readTimerSetting(key))
  const [now, setNow] = useState(() => Date.now())
  const current = (rest?.sessionId ?? null) === sessionId ? rest : null
  const total = (current?.minutes ?? focusModes[current?.mode ?? mode]?.rest ?? minutes) * 60000
  const deadline = current?.deadline
  const remaining = deadline ? Math.min(total, Math.max(0, deadline - now)) : current?.pausedMs ?? 0
  const running = Boolean(deadline && remaining > 0)

  useEffect(() => {
    if (!key) return
    const sync = event => {
      if ((event.key ?? event.detail) !== key) return
      setNow(Date.now())
      setRest(readTimerSetting(key))
    }
    window.addEventListener('storage', sync)
    window.addEventListener(breakChangeEvent, sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener(breakChangeEvent, sync)
    }
  }, [key])

  useEffect(() => {
    if (!running) return
    const tick = () => setNow(Date.now())
    const interval = window.setInterval(tick, 200)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])

  useEffect(() => {
    if (standalone || sessionId || !deadline || remaining > 0) return
    setRest(null)
    writeTimerSetting(key, null)
  }, [deadline, key, remaining, sessionId, standalone])

  function update(value) {
    setNow(Date.now())
    setRest(value)
    writeTimerSetting(key, value)
    // Other hook instances in this tab (e.g. the session alerts) follow the change.
    window.dispatchEvent(new CustomEvent(breakChangeEvent, { detail: key }))
  }

  function end() {
    update(sessionId ? { sessionId, mode } : null)
  }

  return {
    active: remaining > 0,
    complete: standalone && Boolean(current) && remaining === 0,
    readyToStart: Boolean(sessionId && !current),
    paused: Boolean(current?.pausedMs),
    remaining, total, end,
    start: () => {
      if (standalone) {
        const saved = readTimerSetting(key)
        const now = Date.now()
        update(saved?.pausedMs || saved?.deadline > now ? saved : { minutes, deadline: now + minutes * 60000 })
        return
      }
      if (!sessionId || current) return
      const saved = readTimerSetting(key)
      update(saved?.sessionId === sessionId ? saved : { sessionId, mode, deadline: Date.now() + total })
    },
    pause: () => {
      const pausedMs = Math.min(total, Math.max(0, deadline - Date.now()))
      if (pausedMs) update({ ...current, deadline: null, pausedMs })
      else if (!standalone) end()
    },
    resume: () => update({ ...current, pausedMs: null, deadline: Date.now() + current.pausedMs }),
    clear: () => update(null),
  }
}
