import { useEffect, useRef, useState } from 'react'
import TestResults from '../components/test/TestResults.jsx'
import QuestionLoadError from '../components/study/QuestionLoadError.jsx'
import TestSessionView from '../components/test/TestSessionView.jsx'
import TestSetup from '../components/test/TestSetup.jsx'
import { useModeHistory } from '../context/QuestionHistoryContext.jsx'
import { useQuestionBank } from '../hooks/useQuestionBank.js'
import { TEST_MODE } from '../utils/questionHistory.js'
import { TEST_STATUS, createTestSession } from '../utils/testSession.js'

// manage test setup and the active test
export default function Test() {
  const { status, bank, error, retry } = useQuestionBank()
  const testHistory = useModeHistory(TEST_MODE, status === 'ready' ? bank : null)
  const [session, setSession] = useState(null)
  const starting = useRef(false)
  const heading = useRef(null)

  // guard against starting the same test twice
  function startTest(prepared) {
    if (starting.current) return
    starting.current = true
    // start the clock and shuffle only once
    setSession(createTestSession(prepared, { now: Date.now(), testId: prepared.testId }))
  }

  // return to the format picker
  function backToSetup() {
    setSession(null)
  }

  // restore focus when setup opens again
  useEffect(() => {
    if (session === null && starting.current) {
      starting.current = false
      heading.current.focus()
    }
  }, [session])

  return (
    <>
      <h1 ref={heading} tabIndex={-1}>Test Mode</h1>
      {session?.status === TEST_STATUS.SUBMITTED ? (
        <TestResults session={session} onBackToSetup={backToSetup} />
      ) : session ? (
        <TestSessionView initialSession={session} bank={bank} onFinish={setSession} onBackToSetup={backToSetup} />
      ) : (
        <>
          <p className="lead">
            Timed practice tests. Unlike Study Mode, you answer every question first and submit at the end. Your score
            and the explanations appear after you submit.
          </p>
          {status === 'loading' && <p role="status">Loading questions…</p>}
          {status === 'error' && <QuestionLoadError message={error} onRetry={retry} />}
          {status === 'ready' && <TestSetup bank={bank} history={testHistory} onStart={startTest} />}
        </>
      )}
    </>
  )
}
