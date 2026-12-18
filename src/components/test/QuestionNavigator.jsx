import { useLayoutEffect, useRef } from 'react'
import { getQuestionStatus } from '../../utils/testSession.js'

// show question numbers with answer and review flags
export default function QuestionNavigator({ session, onJump, focusCurrent = false }) {
  const grid = useRef(null)
  const current = useRef(null)

  useLayoutEffect(() => {
    const panel = grid.current
    const button = current.current
    if (focusCurrent) button.focus({ preventScroll: true })
    // keep the current number visible without scrolling the page
    const top = button.offsetTop - 6
    const bottom = button.offsetTop + button.offsetHeight + 6
    if (top < panel.scrollTop) panel.scrollTop = top
    else if (bottom > panel.scrollTop + panel.clientHeight) panel.scrollTop = bottom - panel.clientHeight
  }, [session.currentIndex, focusCurrent])

  return (
    <nav aria-label="Question navigator">
      <div className="question-key">
        <span>Unanswered</span>
        <span>✓ Answered</span>
        <span>⚑ Marked</span>
      </div>
      <div className="question-grid" ref={grid}>
        {session.questions.map((question, index) => {
          const { questionNumber, isCurrent, isAnswered, isMarkedForReview } = getQuestionStatus(session, index)
          const answer = isAnswered ? 'answered' : 'unanswered'
          const state = isMarkedForReview ? 'marked' : answer
          return (
            <button
              key={question.id}
              type="button"
              ref={isCurrent ? current : null}
              className={`question-number question-number--${state}`}
              aria-current={isCurrent || undefined}
              aria-label={`Question ${questionNumber}, ${answer}${isMarkedForReview ? ', marked for review' : ''}`}
              onClick={() => onJump(index)}
            >
              {questionNumber}
              <span aria-hidden="true">{isAnswered && '✓'}{isMarkedForReview && '⚑'}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
