import { useEffect, useRef } from 'react'
import { standaloneBreakKey } from '../pages/timerSettings'
import { useStudyBreak } from '../pages/useStudyBreak'
import { playAlertSound, unlockAlertSound } from './alertSound'
import { useStudy } from './StudyProvider'

// Plays a chime when focus time runs out, when the hourly break prompt appears,
// and when a break ends. Mounted once at the app root so it also rings while the
// focus screen is minimized or another page is open.
export function useSessionAlerts() {
  const study = useStudy()
  const standalone = useStudyBreak(standaloneBreakKey, { standalone: true })
  const active = study.active
  const signals = {
    focus: active?.status === 'running' && (study.remainingMs === 0 || study.checkpointDue),
    break: active?.break?.status === 'running' && study.breakRemainingMs === 0,
    standalone: standalone.complete,
  }
  // Start from the current state so an already-finished timer does not ring on load.
  const previous = useRef(null)
  previous.current ??= signals

  useEffect(() => unlockAlertSound(), [])

  useEffect(() => {
    const before = previous.current
    previous.current = signals
    if (signals.focus && !before.focus) playAlertSound('focus')
    else if ((signals.break && !before.break) || (signals.standalone && !before.standalone)) playAlertSound('break')
  })
}
