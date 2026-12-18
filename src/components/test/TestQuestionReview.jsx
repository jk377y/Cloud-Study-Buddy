import { useState } from 'react'
import { getOptionResults } from '../../utils/answerEvaluation.js'
import QuestionCard from '../study/QuestionCard.jsx'

// give unanswered questions their own review category
function status(entry) {
  if (!entry.isAnswered) return 'Unanswered'
  return entry.isCorrect ? 'Correct' : 'Incorrect'
}

// review submitted answers by result
export default function TestQuestionReview({ session, onBack }) {
  const [filter, setFilter] = useState('All Questions')
  const [position, setPosition] = useState(0)
  const { questions, markedForReviewIds, totals } = session.result
  // keep the original question positions when filtering answers
  const matches = questions.map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => filter === 'All Questions' || status(entry) === filter)
  const current = matches[position]
  const question = current && session.questions[current.index]
  const entry = current?.entry

  return (
    <>
      <div className="test-row">
        <button className="button button--secondary" onClick={onBack}>Results overview</button>
        <label>Filter answers{' '}
          <select value={filter} onChange={(event) => {
            setFilter(event.target.value)
            setPosition(0)
          }}>
            <option value="All Questions">All Questions ({totals.total})</option>
            <option value="Correct">Correct ({totals.correct})</option>
            <option value="Incorrect">Incorrect ({totals.incorrect})</option>
            <option value="Unanswered">Unanswered ({totals.unanswered})</option>
          </select>
        </label>
      </div>
      {!current ? <p role="status">No questions match this filter.</p> : (
        <>
          <div className="test-row">
            <button className="button" disabled={!position} onClick={() => setPosition(position - 1)}>Previous</button>
            <select aria-label="Jump to question" value={position} onChange={(event) => setPosition(Number(event.target.value))}>
              {matches.map(({ index }, i) => <option key={index} value={i}>Question {index + 1}</option>)}
            </select>
            <button className="button" disabled={position === matches.length - 1} onClick={() => setPosition(position + 1)}>Next</button>
          </div>
          <div aria-live="polite">
            <strong>Question {current.index + 1} of {totals.total}</strong>
            {markedForReviewIds.includes(question.id) && ' · Marked for review'}
            {!entry.isAnswered && (
              <p>{entry.selectedOptionIds.length
                ? `You selected ${entry.selectedOptionIds.length} of ${question.required_selections} required answers. Incomplete responses receive no credit.`
                : 'You selected no answers.'}</p>
            )}
          </div>
          <QuestionCard
            question={question}
            readOnly
            focusOnChange={false}
            unanswered={!entry.isAnswered}
            selectedOptionIds={entry.selectedOptionIds}
            feedback={{ isCorrect: entry.isCorrect, optionResults: getOptionResults(question, entry.selectedOptionIds) }}
          />
        </>
      )}
    </>
  )
}
