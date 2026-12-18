import { useEffect, useRef, useState } from 'react'
import ConfirmDialog from '../common/ConfirmDialog.jsx'
import QuestionReport from '../common/QuestionReport.jsx'
import QuestionCard from './QuestionCard.jsx'
import { useQuestionHistoryStore } from '../../context/QuestionHistoryContext.jsx'
import { STUDY_MODE } from '../../utils/questionHistory.js'
import {
  END_REASON,
  canCheckAnswer,
  canGoToNextQuestion,
  canGoToPreviousQuestion,
  checkAnswer,
  endSession,
  getCurrentQuestion,
  getDisplayDetails,
  getQuestionFeedback,
  getSelectedOptionIds,
  goToNextQuestion,
  goToPreviousQuestion,
  isQuestionChecked,
  isQuestionLocked,
  selectOption,
} from '../../utils/studySession.js'
import { getScopeLabel } from '../../utils/studySetup.js'

// messages for the end of a study round
const FINISHED_NOTES = {
  [END_REASON.COMPLETED]: 'You have checked every question in this session.',
  [END_REASON.POOL_EXHAUSTED]: 'You have been through every question in this round.',
}

// manage the current question and the end of the round
export default function StudySessionView({ prepared, bank, onFinish, onSessionChange }) {
  const { sessionId, scope, missedPractice } = prepared
  const store = useQuestionHistoryStore()
  const [session, setSession] = useState(prepared.session)
  const [confirmingEnd, setConfirmingEnd] = useState(false)
  const endButtonRef = useRef(null)

  const { furthestIndex } = session
  // record the furthest question reached in this round
  useEffect(() => {
    // keep targeted practice out of the normal study cycle
    if (missedPractice) return
    store.recordQuestionDisplayed(STUDY_MODE, {
      bank,
      scope,
      details: getDisplayDetails(session, furthestIndex),
      displayKey: `${sessionId}:${furthestIndex}`,
    })
  }, [store, bank, scope, sessionId, furthestIndex, missedPractice])

  // share the latest session with the parent page
  useEffect(() => {
    onSessionChange?.(session)
  }, [session, onSessionChange])

  const wasConfirming = useRef(false)
  // return focus after dismissing the end prompt
  useEffect(() => {
    if (wasConfirming.current && !confirmingEnd) endButtonRef.current?.focus()
    wasConfirming.current = confirmingEnd
  }, [confirmingEnd])

  const question = getCurrentQuestion(session)
  if (!question) return <p>This session has no questions.</p>

  const isChecked = isQuestionChecked(session, question.id)
  const answeredCount = Object.keys(session.attempts).length
  const totalCount = session.questions.length

  // save the attempt when the student checks an answer
  function handleCheck() {
    const checked = checkAnswer(session)
    if (checked === session) return
    store.recordStudyAttempt(sessionId, checked.attempts[question.id])
    setSession(checked)
  }

  // finish early and open the summary
  function handleConfirmEnd() {
    setConfirmingEnd(false)
    const endedSession = endSession(session)
    setSession(endedSession)
    onFinish(endedSession)
  }

  return (
    <div className="study-session">
      <div className="session-header">
        <p className="session-header__scope">{missedPractice ? 'Missed questions' : getScopeLabel(scope)}</p>
        <p className="session-header__position">
          <span>
            Question {session.viewingIndex + 1} of {totalCount}
          </span>{' '}
          <span className="session-header__answered">· {answeredCount} answered</span>
        </p>
      </div>

      <QuestionCard
        key={question.id}
        showReport={false}
        question={question}
        selectedOptionIds={getSelectedOptionIds(session, question.id)}
        feedback={getQuestionFeedback(session, question.id)}
        readOnly={isQuestionLocked(session, question.id)}
        onSelectOption={(optionId) => setSession((current) => selectOption(current, optionId))}
      />

      {session.ended ? (
        <div className="session-controls">
          <p className="session-controls__note">{FINISHED_NOTES[session.endReason]}</p>
          <button type="button" className="button" onClick={() => onFinish(session)}>
            View results
          </button>
        </div>
      ) : (
        <div className="session-controls">
          {!isChecked && (
            <button
              type="button"
              className="button session-controls__check"
              disabled={!canCheckAnswer(session)}
              onClick={handleCheck}
            >
              Check Answer
            </button>
          )}
          <button
            type="button"
            className="button button--secondary"
            disabled={!canGoToPreviousQuestion(session)}
            onClick={() => setSession((current) => goToPreviousQuestion(current))}
          >
            Previous question
          </button>
          <button
            type="button"
            className="button button--secondary"
            disabled={!canGoToNextQuestion(session)}
            onClick={() => setSession((current) => goToNextQuestion(current))}
          >
            Next question
          </button>
          <button
            type="button"
            className="button button--secondary session-controls__end"
            ref={endButtonRef}
            onClick={() => setConfirmingEnd(true)}
          >
            End Session
          </button>
        </div>
      )}

      <QuestionReport key={`report-${question.id}`} question={question} />

      {confirmingEnd && (
        <ConfirmDialog
          title="End this session?"
          confirmLabel="End Session"
          onConfirm={handleConfirmEnd}
          onCancel={() => setConfirmingEnd(false)}
        >
          <p>
            This finishes the current session now. You have answered {answeredCount} of {totalCount}{' '}
            questions.
          </p>
          <p>Only answered questions count toward your results.</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
