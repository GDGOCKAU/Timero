/** Grace period before a hidden tab counts as an interruption (ms). */
export const VISIBILITY_GRACE_MS = 5000

export function interruptionWarning(count) {
  if (count <= 0) return null
  if (count === 1) return 'You stepped away briefly. Try to keep this tab in front while you study.'
  if (count === 2) return 'Another break in focus. Minimize distractions and stay on this session.'
  if (count === 3) return 'This session is being interrupted repeatedly. Finishing may earn no credit if it continues.'
  if (count === 4) return 'One more long break could mark this session as interrupted, with no study points.'
  return 'This session is now marked interrupted. You can still track time, but it will not earn points or community hours.'
}