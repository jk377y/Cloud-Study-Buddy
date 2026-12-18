import { useEffect, useRef, useState } from 'react'

// keep the save warning on screen until the student acknowledges it
export default function StorageWarning({ message }) {
  // remember which message was acknowledged so a new problem pins again
  const [acknowledged, setAcknowledged] = useState(null)
  const noticeRef = useRef(null)
  const pinned = message !== acknowledged

  // browsers won't scroll a tabbed-to control out from behind a sticky element, so do it here
  useEffect(() => {
    if (!pinned) return

    function keepKeyboardFocusVisible(event) {
      const notice = noticeRef.current
      const target = event.target
      // only keyboard focus, so taps and clicks never move the page
      if (notice.contains(target) || !target.matches(':focus-visible')) return
      const targetBox = target.getBoundingClientRect()
      const noticeBox = notice.getBoundingClientRect()
      if (targetBox.bottom > noticeBox.top && targetBox.top < noticeBox.bottom) {
        target.scrollIntoView({ block: 'center' })
      }
    }

    document.addEventListener('focusin', keepKeyboardFocusVisible)
    return () => document.removeEventListener('focusin', keepKeyboardFocusVisible)
  }, [pinned])

  // unpin without scrolling and keep focus near where the button was
  function handleAcknowledge() {
    setAcknowledged(message)
    noticeRef.current.focus({ preventScroll: true })
  }

  return (
    <div
      ref={noticeRef}
      tabIndex={-1}
      className={`notice notice--warning storage-warning${pinned ? ' storage-warning--pinned' : ''}`}
    >
      <p role="alert">{message}</p>
      {pinned && (
        <button type="button" className="button button--secondary" onClick={handleAcknowledge}>
          Got it
        </button>
      )}
    </div>
  )
}
