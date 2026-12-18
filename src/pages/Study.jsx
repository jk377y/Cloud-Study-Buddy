import { useEffect, useRef, useState } from 'react'
import MissedQuestionReview from '../components/study/MissedQuestionReview.jsx'
import QuestionLoadError from '../components/study/QuestionLoadError.jsx'
import StudySessionView from '../components/study/StudySessionView.jsx'
import StudySetup from '../components/study/StudySetup.jsx'
import StudySummary from '../components/study/StudySummary.jsx'
import { useModeHistory } from '../context/QuestionHistoryContext.jsx'
import { useQuestionBank } from '../hooks/useQuestionBank.js'
import { STUDY_MODE } from '../utils/questionHistory.js'
import { UNLIMITED } from '../utils/questionSelection.js'
import { prepareStudySession } from '../utils/studySetup.js'

// move between study setup and the current round or review
export default function Study() {
  const { status, bank, error, retry } = useQuestionBank()
  const studyHistory = useModeHistory(STUDY_MODE, status === 'ready' ? bank : null)
  const [flow, setFlow] = useState({ stage: 'setup' })
  const [lastReviewedId, setLastReviewedId] = useState(null)
  const heading = useRef(null)
  const returningToSetup = useRef(false)

  // start another unlimited round in the chosen scope
  function startRound(scope) {
    setFlow({
      stage: 'session',
      prepared: prepareStudySession({ bank, history: studyHistory, scope, requestedCount: UNLIMITED }),
    })
  }

  // leave the summary and show setup again
  function backToSetup() {
    returningToSetup.current = true
    setFlow({ stage: 'setup' })
  }

  // move focus to the page heading once setup is back, so it isn't lost on the body
  useEffect(() => {
    if (flow.stage === 'setup' && returningToSetup.current) {
      returningToSetup.current = false
      heading.current.focus()
    }
  }, [flow.stage])

  return (
    <>
      <h1 ref={heading} tabIndex={-1}>Study Mode</h1>
      <p className="lead">Practice at your own pace. Every answer comes with an explanation.</p>

      {status === 'loading' && <p role="status">Loading questions…</p>}

      {status === 'error' && <QuestionLoadError message={error} onRetry={retry} />}

      {status === 'ready' && flow.stage === 'setup' && (
        <StudySetup
          bank={bank}
          history={studyHistory}
          onStart={(prepared) => setFlow({ stage: 'session', prepared })}
        />
      )}

      {status === 'ready' && flow.stage === 'session' && (
        <StudySessionView
          key={flow.prepared.sessionId}
          prepared={flow.prepared}
          bank={bank}
          onFinish={(session) => {
            setLastReviewedId(null)
            setFlow({ stage: 'summary', prepared: flow.prepared, session, reviewId: null })
          }}
        />
      )}

      {status === 'ready' && flow.stage === 'summary' && flow.reviewId === null && (
        <StudySummary
          session={flow.session}
          focusQuestionId={lastReviewedId}
          onReviewQuestion={(questionId) => setFlow({ ...flow, reviewId: questionId })}
          onBackToSetup={backToSetup}
          onStartAnotherRound={() => startRound(flow.prepared.scope)}
        />
      )}

      {status === 'ready' && flow.stage === 'summary' && flow.reviewId !== null && (
        <MissedQuestionReview
          session={flow.session}
          questionId={flow.reviewId}
          onBack={() => {
            setLastReviewedId(flow.reviewId)
            setFlow({ ...flow, reviewId: null })
          }}
        />
      )}
    </>
  )
}
