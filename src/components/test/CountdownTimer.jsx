import { useCountdown } from '../../hooks/useCountdown.js'
import { formatRemainingTime, getTimerStage, TIMER_STAGE } from '../../utils/testTimer.js'

// messages for screen readers at each warning level
const announcements = {
  [TIMER_STAGE.NORMAL]: '',
  [TIMER_STAGE.WARNING]: 'Five minutes or less remaining.',
  [TIMER_STAGE.CRITICAL]: 'One minute or less remaining.',
}

// display the countdown and announce changes in urgency
export default function CountdownTimer({ deadline, onExpire }) {
  const seconds = useCountdown(deadline, onExpire)
  const stage = getTimerStage(seconds)
  return (
    <div className="test-clock">
      <div role="timer" className={`countdown countdown--${stage}`}>
        Time remaining <strong>{formatRemainingTime(seconds)}</strong>
      </div>
      <span className="visually-hidden" role="status">{announcements[stage]}</span>
    </div>
  )
}
