import { useEffect } from 'react'
import { flushSync } from 'react-dom'
import { VISIBILITY_GRACE_MS } from './focusProtection'

export function useFocusProtection(active, dispatch, setFullscreenWarning) {
  const id = active?.id
  const enabled = active?.focusMode
  const pausedAt = active?.pausedAt
  const deadline = active?.focusDeadline
  useEffect(() => {
    if (!id || !enabled) return
    const inactive = () => document.hidden || !document.hasFocus()
    const interrupt = () => {
      if (!pausedAt && inactive()) dispatch({ type: 'focus-auto-pause', id, now: Date.now() })
    }
    const onReturn = () => {
      if (deadline && !inactive()) dispatch({ type: 'focus-return', id, now: Date.now() })
    }
    const onVisibility = () => { interrupt(); onReturn() }
    const onBeforeUnload = (event) => {
      if (pausedAt && !deadline) return
      event.preventDefault()
      event.returnValue = ''
    }
    const onPageHide = () => {
      if (!pausedAt) flushSync(() => dispatch({ type: 'focus-auto-pause', id, now: Date.now() }))
    }
    const onFullscreen = () => setFullscreenWarning(!document.fullscreenElement)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', interrupt)
    window.addEventListener('focus', onReturn)
    onReturn()
    window.addEventListener('beforeunload', onBeforeUnload)
    window.addEventListener('pagehide', onPageHide)
    document.addEventListener('fullscreenchange', onFullscreen)
    const timeout = deadline && window.setTimeout(() => dispatch({
      type: 'focus-expire', id, now: Date.now(),
    }), Math.max(0, deadline - Date.now()))
    return () => {
      if (timeout) window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', interrupt)
      window.removeEventListener('focus', onReturn)
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('pagehide', onPageHide)
      document.removeEventListener('fullscreenchange', onFullscreen)
    }
  }, [id, enabled, pausedAt, deadline, dispatch, setFullscreenWarning])
}

export function focusDeadline(now) {
  return now + VISIBILITY_GRACE_MS
}

let ownedFullscreen = false
export async function requestFocusFullscreen() {
  if (!document.fullscreenEnabled || document.fullscreenElement) return false
  try {
    await document.documentElement.requestFullscreen()
    ownedFullscreen = true
    return true
  } catch { return false }
}

export async function exitFocusFullscreen() {
  if (!ownedFullscreen) return
  ownedFullscreen = false
  if (document.fullscreenElement === document.documentElement) {
    try { await document.exitFullscreen() } catch { /* Browser already exited. */ }
  }
}
