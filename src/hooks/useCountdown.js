import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { getRemainingMs, getRemainingSeconds } from '../utils/testTimer.js'

// use the clock to avoid drift between timer updates
function secondsLeft(deadline) {
  return getRemainingSeconds(getRemainingMs(deadline, Date.now()))
}

// keep the countdown tied to the test deadline
export function useCountdown(deadline, onExpire) {
  const [seconds, setSeconds] = useState(() => secondsLeft(deadline))
  const expiredDeadline = useRef(null)
  const expire = useEffectEvent(onExpire)

  useEffect(() => {
    // update the display and trigger the timeout once per deadline
    function refresh() {
      const remaining = secondsLeft(deadline)
      setSeconds(remaining)
      if (remaining === 0 && expiredDeadline.current !== deadline) {
        expiredDeadline.current = deadline
        expire()
      }
    }

    // check the deadline again when a hidden tab wakes up
    const interval = window.setInterval(refresh, 250)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    refresh()
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [deadline])

  return seconds
}
