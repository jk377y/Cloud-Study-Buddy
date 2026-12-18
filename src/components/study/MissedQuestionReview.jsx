import QuestionCard from './QuestionCard.jsx'
import { getQuestionFeedback, getSelectedOptionIds } from '../../utils/studySession.js'

// show the checked answer and feedback for one missed question
export default function MissedQuestionReview({ session, questionId, onBack }) {
  const question = session.questions.find((candidate) => candidate.id === questionId)
  const feedback = getQuestionFeedback(session, questionId)

  if (!question || !feedback) {
    return (
      <div>
        <p>That question is not part of this session.</p>
        <button type="button" className="button" onClick={onBack}>
          Back to summary
        </button>
      </div>
    )
  }

  return (
    <div className="review">
      <p className="review__label">Reviewing a question you missed. Your answer is locked.</p>

      <QuestionCard
        question={question}
        selectedOptionIds={getSelectedOptionIds(session, questionId)}
        feedback={feedback}
        readOnly
        onSelectOption={() => {}}
      />

      <div className="session-controls">
        <button type="button" className="button" onClick={onBack}>
          Back to summary
        </button>
      </div>
    </div>
  )
}
