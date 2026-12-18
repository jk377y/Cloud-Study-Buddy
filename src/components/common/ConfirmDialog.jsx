import { useEffect, useId, useRef } from 'react'

// ask for confirmation before carrying out an action
export default function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const cancelButtonRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  // open the dialog with cancel focused by default
  useEffect(() => {
    const dialog = dialogRef.current
    const previouslyFocused = document.activeElement

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal()
    } else {
      dialog.setAttribute('open', '')
    }
    cancelButtonRef.current?.focus()

    // return focus to the control that opened the dialog
    return () => {
      if (typeof dialog.close === 'function' && dialog.open) dialog.close()
      else dialog.removeAttribute('open')
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus()
      }
    }
  }, [])

  // handle Escape the same way as the cancel button
  function handleCancelEvent(event) {
    event.preventDefault()
    onCancel()
  }

  return (
    <dialog
      className="dialog"
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancelEvent}
    >
      <h2 className="dialog__title" id={titleId}>
        {title}
      </h2>
      <div className="dialog__body" id={descriptionId}>
        {children}
      </div>
      <div className="dialog__actions">
        <button type="button" className="button button--secondary" ref={cancelButtonRef} onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
