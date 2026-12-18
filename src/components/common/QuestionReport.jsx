import { useEffect, useId, useRef, useState } from 'react'
import { buildQuestionReportUrl, ISSUE_TYPES, NEW_ISSUE_URL } from '../../utils/questionReport.js'
import '../../styles/questionReport.css'

const title = 'Report Issue With Question'

// open a fresh report for the question on screen
export default function QuestionReport({ question }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)

  return (
    <>
      <button type="button" className="report-trigger" ref={trigger} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {title}
      </button>
      {open && <ReportDialog question={question} trigger={trigger} onDismiss={() => setOpen(false)} />}
    </>
  )
}

// collect the issue type and description before leaving the app
function ReportDialog({ question, trigger, onDismiss }) {
  const dialog = useRef(null)
  const heading = useRef(null)
  const description = useRef(null)
  const id = useId()
  const [invalid, setInvalid] = useState(false)
  const [link, setLink] = useState(null)

  // focus the report heading and return to the button on close
  useEffect(() => {
    const modal = dialog.current
    const opener = trigger.current
    if (typeof modal.showModal === 'function') modal.showModal()
    else modal.setAttribute('open', '')
    heading.current.focus()

    return () => {
      if (modal.open && typeof modal.close === 'function') modal.close()
      else modal.removeAttribute('open')
      if (opener?.isConnected) opener.focus()
    }
  }, [trigger])

  // check the draft before opening GitHub
  function continueToGitHub(event) {
    event.preventDefault()
    const url = buildQuestionReportUrl(question, event.currentTarget.elements.issueType.value, description.current.value)
    if (!url) {
      setInvalid(true)
      description.current.focus()
      return
    }

    // keep a fallback link because noopener can return null even on success
    setLink(url)
    try {
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch {
      // leave the draft open if the browser blocks the tab
    }
  }

  return (
    <dialog
      className="dialog report-dialog"
      ref={dialog}
      aria-labelledby={id}
      onCancel={event => {
        event.preventDefault()
        onDismiss()
      }}
    >
      <div className="report-heading">
        <h2 id={id} tabIndex={-1} ref={heading}>{title}</h2>
        <button type="button" className="button button--secondary" aria-label="Close report" onClick={onDismiss}>×</button>
      </div>
      <p><strong>Question ID {question.id}</strong></p>
      <p>{question.question}</p>
      <form noValidate onSubmit={continueToGitHub} onChange={() => setLink(null)}>
        <label htmlFor={id + '-type'}>Issue type</label>
        <select id={id + '-type'} name="issueType">
          {ISSUE_TYPES.map(type => <option key={type}>{type}</option>)}
        </select>
        <label htmlFor={id + '-description'}>Description (required)</label>
        <textarea
          id={id + '-description'}
          ref={description}
          rows={4}
          required
          placeholder="What should we check or change?"
          aria-invalid={invalid}
          aria-describedby={invalid ? id + '-error' : undefined}
          onChange={() => setInvalid(false)}
        />
        {invalid && <p id={id + '-error'} role="alert">Describe the issue before continuing.</p>}
        <p>You need a GitHub account to submit. GitHub issues are public. Leave out personal or sensitive information.</p>
        <p>Review and submit your report on GitHub in a new tab.</p>
        {link && (
          <p role="status">
            If the tab didn’t open, <a href={link} target="_blank" rel="noopener noreferrer">open or copy the prefilled issue link</a>.
            {' '}If the link is too long, <a href={NEW_ISSUE_URL} target="_blank" rel="noopener noreferrer">open a blank issue</a> and paste your report.
          </p>
        )}
        <div className="dialog__actions">
          <button type="button" className="button button--secondary" onClick={onDismiss}>Cancel</button>
          <button type="submit" className="button">Continue to GitHub</button>
        </div>
      </form>
    </dialog>
  )
}
