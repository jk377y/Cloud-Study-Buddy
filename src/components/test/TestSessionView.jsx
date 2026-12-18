import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { useQuestionHistoryStore } from '../../context/QuestionHistoryContext.jsx'
import { TEST_MODE } from '../../utils/questionHistory.js'
import { TEST_COMMIT_STATUS } from '../../utils/questionHistoryStore.js'
import { isTimeExpired, SUBMISSION_REASON } from '../../utils/testTimer.js'
import ConfirmDialog from '../common/ConfirmDialog.jsx'
import CountdownTimer from './CountdownTimer.jsx'
import QuestionCard from '../study/QuestionCard.jsx'
import QuestionNavigator from './QuestionNavigator.jsx'
import { getTestFormat } from '../../utils/examConfig.js'
import { getScopeLabel } from '../../utils/studySetup.js'
import {
  abandonTest,
  canGoToNextQuestion,
  canGoToPreviousQuestion,
  getCurrentQuestion,
  getHistoryCommitDetails,
  getProgressCounts,
  getSelectedOptionIds,
  goToNextQuestion,
  goToPreviousQuestion,
  goToQuestion,
  isMarkedForReview,
  isTestActive,
  selectTestOption,
  submitTest,
  toggleMarkForReview,
} from '../../utils/testSession.js'

// manage the timed test and its confirmation prompts
export default function TestSessionView({ initialSession, bank, onFinish, onBackToSetup }) {
  const [session, setSession] = useState(initialSession)
  const store = useQuestionHistoryStore()
  const latest = useRef(initialSession)
  const [prompt, setPrompt] = useState(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const dialog = useRef(null)
  const questionArea = useRef(null)
  const question = getCurrentQuestion(session)
  const marked = isMarkedForReview(session, question.id)
  const { total, answered, unanswered, markedForReview } = getProgressCounts(session)

  const active = isTestActive(session)
  // pause page changes while the student decides whether to leave
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    currentLocation.pathname !== nextLocation.pathname
  )
  const blocked = blocker.state === 'blocked'

  // warn before closing or reloading an active test
  useEffect(() => {
    if (!active) return
    function warn(event) {
      if (!isTestActive(latest.current)) return
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [active])

  // save the submitted test before showing results
  function commit(submitted) {
    const details = getHistoryCommitDetails(submitted)
    try {
      const status = store.commitSubmittedTest(TEST_MODE, { bank, ...details, result: submitted.result })
      if (status !== TEST_COMMIT_STATUS.COMMITTED && status !== TEST_COMMIT_STATUS.ALREADY_COMMITTED) {
        throw new Error('History commit was not confirmed.')
      }
    } catch {
      // keep the same test ID for retries
      setSession(submitted)
      return
    }
    onFinish(submitted)
  }

  // handle both manual submission and timeout
  function finish(reason) {
    if (!isTestActive(latest.current)) return
    const submitted = submitTest(latest.current, { now: Date.now(), reason })
    // lock the test before history updates can trigger a second submission
    latest.current = submitted
    if (blocked) blocker.reset()
    commit(submitted)
  }

  // check for a timeout before accepting another action
  function canContinue() {
    if (!isTestActive(latest.current)) return false
    if (!isTimeExpired(latest.current.deadline, Date.now())) return true
    finish(SUBMISSION_REASON.TIME_EXPIRED)
    return false
  }

  // close the question list when navigation interrupts the test
  const handleBlock = useEffectEvent(() => {
    if (!active) return blocker.reset()
    if (dialog.current?.open) dialog.current.close()
    canContinue()
  })
  useLayoutEffect(() => {
    if (blocked) handleBlock()
  }, [blocked])

  // keep the latest answer available between renders
  function update(change) {
    if (!canContinue()) return
    latest.current = change(latest.current)
    setSession(latest.current)
  }

  // stay on the test and dismiss the prompt
  function cancelPrompt() {
    if (!canContinue()) return
    if (blocked) blocker.reset()
    setPrompt(null)
  }

  // abandon the test and continue to the requested page
  function leave() {
    if (!canContinue()) return
    latest.current = abandonTest(latest.current)
    if (blocked) blocker.proceed()
    else onBackToSetup()
  }

  // offer a retry while keeping submitted answers locked
  if (!active) {
    return (
      <section className="notice notice--warning" role="alert">
        <h2>Test history update failed</h2>
        <p>Your answers are locked. Your result is not finalized yet. Retry before leaving this page or the result may be lost.</p>
        <button type="button" className="button" autoFocus onClick={() => commit(session)}>
          Retry history update
        </button>
      </section>
    )
  }

  // open the question list while time remains
  function openQuestions() {
    if (!canContinue()) return
    dialog.current.showModal()
    setPanelOpen(true)
  }

  // close the list and focus the chosen question
  function jump(index) {
    if (dialog.current.open) dialog.current.close()
    if (index === session.currentIndex) {
      if (canContinue()) questionArea.current.querySelector('.question-card').focus()
    } else {
      update((current) => goToQuestion(current, index))
    }
  }

  return (
    <div className="active-test">
      <CountdownTimer deadline={session.deadline} onExpire={() => finish(SUBMISSION_REASON.TIME_EXPIRED)} />
      <div className="test-row">
        <div>
          <h2>{getTestFormat(session.formatId).name}</h2>
          <p>{getScopeLabel(session.scope)}</p>
        </div>
        <button type="button" className="button button--secondary" onClick={() => canContinue() && setPrompt('leave')}>
          Back to Setup
        </button>
      </div>
      <div className="test-layout">
        <div ref={questionArea}>
          <div className="test-row" aria-live="polite">
            <strong>Question {session.currentIndex + 1} of {total}</strong>
            <span>{answered} answered · {markedForReview} marked for review</span>
          </div>
          <div className="test-row test-actions">
            <button
              type="button"
              className="button button--secondary test-mark"
              aria-pressed={marked}
              onClick={() => update(toggleMarkForReview)}
            >
              <span aria-hidden="true">{marked ? '⚑' : '⚐'}</span> Mark for Review
            </button>
            <button type="button" className="button test-questions" aria-haspopup="dialog" onClick={openQuestions}>
              Questions
            </button>
          </div>
          <QuestionCard
            key={question.id}
            question={question}
            selectedOptionIds={getSelectedOptionIds(session, question.id)}
            feedback={null}
            onSelectOption={(id) => update((current) => selectTestOption(current, id))}
          />
          <div className="test-row test-actions">
            <button
              type="button"
              className="button button--secondary"
              disabled={!canGoToPreviousQuestion(session)}
              onClick={() => update(goToPreviousQuestion)}
            >
              Previous
            </button>
            <button
              type="button"
              className="button"
              disabled={!canGoToNextQuestion(session)}
              onClick={() => update(goToNextQuestion)}
            >
              Next
            </button>
          </div>
          <button type="button" className="button test-submit" onClick={() => canContinue() && setPrompt('submit')}>
            Submit Test
          </button>
        </div>
        <aside className="test-sidebar">
          <h2>Questions</h2>
          <QuestionNavigator session={session} onJump={jump} />
        </aside>
      </div>
      <dialog
        className="dialog test-panel"
        aria-label="Questions"
        ref={dialog}
        onClose={() => setPanelOpen(false)}
      >
        <div className="test-row">
          <h2>Questions</h2>
          <button type="button" className="button button--secondary" onClick={() => dialog.current.close()}>
            Close
          </button>
        </div>
        {panelOpen && <QuestionNavigator session={session} onJump={jump} focusCurrent />}
      </dialog>
      {blocked || prompt === 'leave' ? (
        <ConfirmDialog
          key="leave"
          title="Leave this test?"
          cancelLabel="Continue Test"
          confirmLabel="Leave Test"
          onCancel={cancelPrompt}
          onConfirm={leave}
        >
          <p>Leaving discards this attempt and all your answers. You cannot resume it later.</p>
        </ConfirmDialog>
      ) : prompt === 'submit' && (
        <ConfirmDialog
          key="submit"
          title="Submit this test?"
          cancelLabel="Return to Test"
          confirmLabel="Confirm Submission"
          onCancel={cancelPrompt}
          onConfirm={() => finish(SUBMISSION_REASON.MANUAL)}
        >
          <p>Unanswered questions: {unanswered}</p>
          <p>Marked for review: {markedForReview}</p>
          <p>You cannot change your answers after submitting.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
