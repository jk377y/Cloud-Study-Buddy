export const TIMER_STAGE = Object.freeze({
  NORMAL: 'normal',
  WARNING: 'warning',
  CRITICAL: 'critical',
})

export const SUBMISSION_REASON = Object.freeze({
  MANUAL: 'manual',
  TIME_EXPIRED: 'time-expired',
})

// show warnings at five minutes and one minute
export const WARNING_SECONDS = 5 * 60
export const CRITICAL_SECONDS = 60

export function minutesToMs(minutes) {
  return minutes * 60 * 1000
}

// work out when the test must finish
export function getDeadline(startedAt, durationMs) {
  return startedAt + durationMs
}

// keep the countdown from going below zero
export function getRemainingMs(deadline, now) {
  return Math.max(0, deadline - now)
}

export function getRemainingSeconds(remainingMs) {
  // keep one second on the clock until the deadline
  return Math.ceil(Math.max(0, remainingMs) / 1000)
}

// check the deadline even between timer updates
export function isTimeExpired(deadline, now) {
  return now >= deadline
}

// pick the warning level for the time left
export function getTimerStage(remainingSeconds) {
  if (remainingSeconds <= CRITICAL_SECONDS) return TIMER_STAGE.CRITICAL
  if (remainingSeconds <= WARNING_SECONDS) return TIMER_STAGE.WARNING
  return TIMER_STAGE.NORMAL
}

// show hours only when the countdown needs them
export function formatRemainingTime(totalSeconds) {
  const seconds = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secondsPart = String(seconds % 60).padStart(2, '0')

  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${secondsPart}`
  return `${minutes}:${secondsPart}`
}

// cap the elapsed time at the test limit
export function getElapsedMs({ startedAt, durationMs, submission }) {
  if (!submission) return null
  if (submission.reason === SUBMISSION_REASON.TIME_EXPIRED) return durationMs
  return Math.min(Math.max(0, submission.submittedAt - startedAt), durationMs)
}
