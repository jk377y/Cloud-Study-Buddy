import { useEffect, useRef, useState } from 'react'
import { getTestFormat } from '../../utils/examConfig.js'
import { getScopeLabel } from '../../utils/studySetup.js'
import { formatRemainingTime, SUBMISSION_REASON } from '../../utils/testTimer.js'
import TestQuestionReview from './TestQuestionReview.jsx'

// show the final score and let the student review answers
export default function TestResults({ session, onBackToSetup }) {
  const [review, setReview] = useState(false)
  const heading = useRef(null)
  const { result } = session
  const { totals } = result
  const expired = result.submissionReason === SUBMISSION_REASON.TIME_EXPIRED

  // move focus to the results heading
  useEffect(() => {
    heading.current.focus()
  }, [review])

  return (
    <section className="test-results">
      <div className="test-row">
        <h2 ref={heading} tabIndex={-1}>
          {review ? 'Answer review' : expired ? 'Time expired. Test submitted automatically.' : 'Test submitted'}
        </h2>
        <button className="button button--secondary" onClick={onBackToSetup}>Back to Setup</button>
      </div>
      {review ? (
        <TestQuestionReview session={session} onBack={() => setReview(false)} />
      ) : (
        <>
          <div className="question-card">
            <h3>{getTestFormat(result.formatId).name} · {getScopeLabel(result.scope)}</h3>
            <p>Practice score <strong className="practice-score">{totals.percentage}%</strong></p>
            <div className="test-row">
              <strong>{totals.total} questions</strong>
              <span>{totals.correct} correct</span>
              <span>{totals.incorrect} incorrect</span>
              <span>{totals.unanswered} unanswered</span>
            </div>
            <p>
              Time used {formatRemainingTime(result.elapsedMs / 1000)} · Time limit {formatRemainingTime(result.durationMs / 1000)}
              {!expired && ' · Submitted manually'}
            </p>
            <small>This independent practice score is not an official AWS exam result.</small>
          </div>
          <div className="test-row">
            <h3>Performance by domain</h3>
            <button className="button" onClick={() => setReview(true)}>Review answers</button>
          </div>
          {result.byDomain.map(({ domain, correct, total, percentage }) => (
            <div key={domain}>
              <div className="test-row">
                <strong>{getScopeLabel(domain)}</strong>
                <span>{correct} of {total} correct · {percentage}%</span>
              </div>
              <progress aria-label={getScopeLabel(domain)} value={percentage} max="100" />
            </div>
          ))}
        </>
      )}
    </section>
  )
}
