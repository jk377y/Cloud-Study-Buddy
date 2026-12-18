import { useEffect, useRef } from 'react'
import { END_REASON, getSessionSummary } from '../../utils/studySession.js'
import { UNLIMITED } from '../../utils/questionSelection.js'

// match the heading to how the round ended
const HEADINGS = {
  [END_REASON.COMPLETED]: 'Session complete',
  [END_REASON.POOL_EXHAUSTED]: 'Round complete',
  [END_REASON.ENDED_BY_STUDENT]: 'Session ended early',
  [END_REASON.NO_QUESTIONS]: 'No questions in this session',
}

// show the score and missed questions from this round
export default function StudySummary({
  session,
  onReviewQuestion,
  onBackToSetup,
  onStartAnotherRound,
  focusQuestionId = null,
  backLabel = 'Back to setup',
}) {
  const summary = getSessionSummary(session)
  const headingRef = useRef(null)
  const reviewButtonRefs = useRef({})

  // return focus to the last question reviewed
  useEffect(() => {
    const returnTarget = focusQuestionId ? reviewButtonRefs.current[focusQuestionId] : null
    ;(returnTarget ?? headingRef.current)?.focus()
  }, [focusQuestionId])

  const roundUsedUp = session.endReason === END_REASON.POOL_EXHAUSTED
  const isUnlimited = session.requestedCount === UNLIMITED

  return (
    <section className="summary" aria-labelledby="summary-heading">
      <h2 id="summary-heading" className="summary__heading" tabIndex={-1} ref={headingRef}>
        {HEADINGS[summary.endReason] ?? 'Session summary'}
      </h2>

      {roundUsedUp && isUnlimited && (
        <p className="summary__message">You have been through every question in this round.</p>
      )}

      <dl className="summary__stats">
        <div className="summary__stat">
          <dt>Answered</dt>
          <dd>
            {summary.answeredCount} of {summary.sessionLength}
          </dd>
        </div>
        <div className="summary__stat">
          <dt>Correct</dt>
          <dd>{summary.correctCount}</dd>
        </div>
        <div className="summary__stat">
          <dt>Incorrect</dt>
          <dd>{summary.incorrectCount}</dd>
        </div>
        <div className="summary__stat">
          <dt>Score</dt>
          <dd>
            {summary.percentage === null ? (
              <>
                <span aria-hidden="true">—</span>
                <span className="visually-hidden">No score, because no answers were checked</span>
              </>
            ) : (
              `${summary.percentage}%`
            )}
          </dd>
        </div>
      </dl>

      {!summary.hasAnswers && <p>No answers were checked in this session, so there is no score.</p>}

      {summary.hasAnswers && summary.incorrectCount === 0 && (
        <p>You answered every checked question correctly.</p>
      )}

      {summary.missedQuestions.length > 0 && (
        <>
          <h3 className="summary__subheading">Questions you missed</h3>
          <ol className="missed-list">
            {summary.missedQuestions.map(({ question }, index) => (
              <li className="missed-list__item" key={question.id}>
                <p className="missed-list__question">{question.question}</p>
                <button
                  type="button"
                  className="button button--secondary"
                  aria-label={`Review missed question ${index + 1}`}
                  ref={(element) => {
                    reviewButtonRefs.current[question.id] = element
                  }}
                  onClick={() => onReviewQuestion(question.id)}
                >
                  Review
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      <div className="summary__actions">
        {roundUsedUp && isUnlimited && (
          <button type="button" className="button" onClick={onStartAnotherRound}>
            Start another round
          </button>
        )}
        <button
          type="button"
          className={roundUsedUp && isUnlimited ? 'button button--secondary' : 'button'}
          onClick={onBackToSetup}
        >
          {backLabel}
        </button>
      </div>
    </section>
  )
}
