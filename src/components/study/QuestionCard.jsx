import { useEffect, useId, useRef } from 'react'
import QuestionReport from '../common/QuestionReport.jsx'

const COUNT_WORDS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX']

// labels for each combination of selected and correct choices
const OUTCOME_TEXT = {
  'selected-correct': { symbol: '✓', text: 'Correct. You selected this answer.' },
  'selected-incorrect': { symbol: '✗', text: 'Incorrect. You selected this answer.' },
  'missed-correct': { symbol: '✓', text: 'This is a correct answer. You did not select it.' },
  'unselected-incorrect': { symbol: '✗', text: 'This is not a correct answer.' },
}

// tell the student how many answers to choose
export function getSelectInstruction(question) {
  const count = question.required_selections
  const word = COUNT_WORDS[count] ?? String(count)
  return `Select ${word} ${count === 1 ? 'answer' : 'answers'}`
}

// show the prompt and choices with feedback when available
export default function QuestionCard({
  question,
  selectedOptionIds,
  feedback,
  readOnly = false,
  unanswered = false,
  focusOnChange = true,
  showReport = true,
  onSelectOption,
}) {
  const idPrefix = useId()
  const cardRef = useRef(null)
  const resultRef = useRef(null)

  const isMultiple = question.type === 'multiple'
  const required = question.required_selections
  const hasFeedback = feedback !== null

  // focus the new card when the question changes
  useEffect(() => {
    if (focusOnChange) cardRef.current?.focus()
  }, [question.id, focusOnChange])

  // only move focus to feedback when the answer is first checked
  const wasChecked = useRef(hasFeedback)
  useEffect(() => {
    if (hasFeedback && !wasChecked.current) resultRef.current?.focus()
    wasChecked.current = hasFeedback
  }, [hasFeedback])

  return (
    <section className="question-card" ref={cardRef} tabIndex={-1}>
      <fieldset className="question-card__fieldset">
        <legend className="question-card__question">{question.question}</legend>

        <p className="question-card__instruction" aria-live="polite">
          {getSelectInstruction(question)}
          {isMultiple && !readOnly && ` (${selectedOptionIds.length} of ${required} selected)`}
        </p>

        {unanswered ? (
          <div className="result-banner" role="status">Unanswered</div>
        ) : hasFeedback && (
          <div
            className={`result-banner result-banner--${feedback.isCorrect ? 'correct' : 'incorrect'}`}
            ref={resultRef}
            tabIndex={-1}
            role="status"
          >
            <span aria-hidden="true">{feedback.isCorrect ? '✓ ' : '✗ '}</span>
            {feedback.isCorrect ? 'Correct' : 'Incorrect'}
          </div>
        )}

        <div className="answer-list">
          {question.options.map((option, index) => {
            const isSelected = selectedOptionIds.includes(option.id)
            const result = feedback?.optionResults.find((entry) => entry.optionId === option.id)
            const outcome = result ? OUTCOME_TEXT[result.outcome] : null

            const isAtLimit = isMultiple && !isSelected && selectedOptionIds.length >= required
            const inputId = `${idPrefix}-option-${option.id}`
            const feedbackId = `${inputId}-feedback`
            const classNames = ['answer-option']
            if (result) classNames.push(`answer-option--${result.outcome}`)

            return (
              <div className={classNames.join(' ')} key={option.id}>
                <label className="answer-option__label" htmlFor={inputId}>
                  <input
                    id={inputId}
                    type={isMultiple ? 'checkbox' : 'radio'}
                    name={`${idPrefix}-answer`}
                    checked={isSelected}
                    disabled={readOnly || isAtLimit}
                    aria-describedby={result ? feedbackId : undefined}
                    onChange={() => onSelectOption(option.id)}
                  />
                  <span className="answer-option__letter" aria-hidden="true">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="answer-option__text">{option.text}</span>
                </label>

                {result && (
                  <div className="answer-option__feedback" id={feedbackId}>
                    <p className="answer-option__outcome">
                      <span aria-hidden="true">{outcome.symbol} </span>
                      {outcome.text}
                    </p>
                    <p className="answer-option__explanation">{result.explanation}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </fieldset>

      {hasFeedback && (
        <p className="question-card__reference">
          <a href={question.reference} target="_blank" rel="noopener noreferrer">
            Read the AWS documentation for this topic
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </p>
      )}
      {showReport && <QuestionReport key={question.id} question={question} />}
    </section>
  )
}
