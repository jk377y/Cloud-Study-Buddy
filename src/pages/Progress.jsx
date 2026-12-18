import { useEffect, useRef, useState } from 'react'
import ClearHistory from '../components/progress/ClearHistory.jsx'
import MissedPractice from '../components/progress/MissedPractice.jsx'
import { Link } from 'react-router-dom'
import { useProgress } from '../context/QuestionHistoryContext.jsx'
import { useQuestionBank } from '../hooks/useQuestionBank.js'
import { getTestFormat } from '../utils/examConfig.js'
import { getActiveMissedIds, getRecentTests, getStudyStats } from '../utils/progress.js'
import { formatQuestionCount, getScopeLabel, prepareMissedPractice } from '../utils/studySetup.js'
import '../styles/progress.css'

// display the test date in the local time zone
function CompletionDate({ timestamp }) {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return <time dateTime={date.toISOString()}>{date.toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
}

// switch between the dashboard and missed practice
export default function Progress() {
  const { bank, status, retry } = useQuestionBank()
  const [practice, setPractice] = useState(null)
  const heading = useRef(null)
  const returning = useRef(false)

  // focus the dashboard heading when practice ends
  useEffect(() => {
    if (!practice && returning.current) heading.current.focus()
    returning.current = Boolean(practice)
  }, [practice])

  if (practice) {
    return <MissedPractice prepared={practice} bank={bank} onBack={() => setPractice(null)} />
  }

  return (
    <>
      <h1 tabIndex={-1} ref={heading}>Progress</h1>
      <Dashboard bank={bank} status={status} retry={retry} onStart={setPractice} />
      <ClearHistory />
    </>
  )
}

// gather study totals and recent test scores
function Dashboard({ bank, status, retry, onStart }) {
  const { studyAttempts, testResults } = useProgress()
  const study = getStudyStats(studyAttempts)
  const missed = status === 'ready' ? getActiveMissedIds(studyAttempts, bank) : null
  const recent = getRecentTests(testResults)

  return (
    <>
      <p className="lead">Your activity in this browser. Study accuracy includes every checked answer, including repeats.</p>

      <dl className="summary__stats progress-stats">
        <div className="summary__stat">
          <dt>Total Study Attempts</dt>
          <dd>{study.total}</dd>
        </div>
        <div className="summary__stat">
          <dt>Overall Study Accuracy</dt>
          <dd>{study.accuracy === null ? '—' : `${study.accuracy}%`}</dd>
        </div>
        <div className="summary__stat">
          <dt>Tests Completed</dt>
          <dd>{testResults.length}</dd>
        </div>
        <div className="summary__stat">
          <dt>Active Missed Questions</dt>
          <dd aria-live="polite">{missed?.length ?? '—'}</dd>
        </div>
      </dl>
      {status === 'error' && (
        <div className="notice notice--warning" role="alert">
          <p>We couldn’t load the question bank to check your active missed questions.</p>
          <button className="button" onClick={retry}>Try Again</button>
        </div>
      )}
      {missed?.length === 0 && <p>You’re all caught up. No missed questions to practice.</p>}
      {missed?.length > 0 && (
        <button className="button" onClick={() => onStart(prepareMissedPractice(bank, missed))}>
          Practice Missed Questions
        </button>
      )}

      <section className="card progress-section">
        <h2>Study performance by domain</h2>
        {!study.total && <p>Check an answer in Study Mode to see your accuracy here.</p>}
        {study.byDomain.map(({ domain, total, correct, accuracy }) => (
          <div className="progress-entry" key={domain}>
            <div className="test-row">
              <strong>{getScopeLabel(domain)}</strong>
              <span>{total ? `${correct} of ${total} correct · ${accuracy}%` : 'No attempts yet'}</span>
            </div>
            {total > 0 && <progress aria-label={getScopeLabel(domain)} max="100" value={accuracy} />}
          </div>
        ))}
        {!study.total && <Link className="button" to="/study">Start studying</Link>}
      </section>

      <section className="card progress-section">
        <h2>Recent test results</h2>
        {recent.length ? (
          <ol className="progress-tests">
            {recent.map(result => (
              <li className="test-row progress-entry" key={result.testId}>
                <div>
                  <strong>{getTestFormat(result.formatId).name}</strong>
                  <p>{getScopeLabel(result.scope)} · {formatQuestionCount(result.totals.total)}</p>
                  <CompletionDate timestamp={result.submittedAt} />
                </div>
                <strong>Practice score {result.totals.percentage}%</strong>
              </li>
            ))}
          </ol>
        ) : (
          <>
            <p>No completed tests yet. Submit a practice test to see your score here.</p>
            <Link className="button" to="/test">Take a practice test</Link>
          </>
        )}
      </section>
    </>
  )
}
