import { CornersOutIcon } from '@phosphor-icons/react'
import { useStudy } from '../state/StudyProvider'
import { useStudyBreak } from '../pages/useStudyBreak'
import { clockTime, standaloneBreakKey } from '../pages/timerSettings'

// Compact session bar shown on other pages while the focus screen is minimized.
export function MiniTimer({ t, onOpen }) {
  const study = useStudy()
  const standalone = useStudyBreak(standaloneBreakKey, { standalone: true })
  const state = sessionState(study, standalone, t)
  if (!state) return null
  return <aside className="mini-timer" aria-label={t.activeSession}
    data-scene={state.rest ? 'break' : 'focus'} data-paused={Boolean(state.paused)}>
    <span className="mini-timer-status"><i aria-hidden="true" /><span>{state.label}</span></span>
    {state.ms != null && <span className="mini-timer-clock" role="timer" dir="ltr">{clockTime(state.ms)}</span>}
    <button type="button" className="timer-button primary mini-timer-open" onClick={onOpen}>
      <CornersOutIcon aria-hidden="true" weight="bold" />{t.showFocus}
    </button>
  </aside>
}

function sessionState(study, standalone, t) {
  const active = study.active
  const rest = active?.break
  if (rest?.status === 'running' || rest?.status === 'paused') {
    const paused = rest.status === 'paused'
    return { label: paused ? t.restPaused : t.rest, ms: study.breakRemainingMs, rest: true, paused }
  }
  if (active?.checkpoint) return { label: t.hourOfFocus }
  if (active?.status === 'running' || active?.status === 'paused') {
    const paused = active.status === 'paused'
    return { label: paused ? t.paused : t.working, ms: study.remainingMs, paused }
  }
  if (active) return { label: active.plannedMs && active.elapsedMs >= active.plannedMs ? t.complete : t.ended }
  if (standalone.active) {
    return { label: standalone.paused ? t.restPaused : t.rest, ms: standalone.remaining, rest: true, paused: standalone.paused }
  }
  if (standalone.complete) return { label: t.breakComplete, rest: true }
  return null
}
