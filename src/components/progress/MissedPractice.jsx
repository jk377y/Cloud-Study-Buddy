import { useState } from 'react'
import MissedQuestionReview from '../study/MissedQuestionReview.jsx'
import StudySessionView from '../study/StudySessionView.jsx'
import StudySummary from '../study/StudySummary.jsx'

// switch between missed practice and its review screens
export default function MissedPractice({ prepared, bank, onBack }) {
  const [finished, setFinished] = useState(null)
  const [reviewId, setReviewId] = useState(null)
  const [lastReviewed, setLastReviewed] = useState(null)

  return (
    <>
      <h1>Practice Missed Questions</h1>
      {!finished ? (
        <StudySessionView prepared={prepared} bank={bank} onFinish={setFinished} />
      ) : reviewId ? (
        <MissedQuestionReview
          session={finished}
          questionId={reviewId}
          onBack={() => {
            setLastReviewed(reviewId)
            setReviewId(null)
          }}
        />
      ) : (
        <StudySummary
          session={finished}
          onReviewQuestion={setReviewId}
          focusQuestionId={lastReviewed}
          backLabel="Back to Progress"
          onBackToSetup={onBack}
        />
      )}
    </>
  )
}
