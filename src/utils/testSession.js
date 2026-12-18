import { getUpdatedSelection, hasRequiredSelections } from './answerEvaluation.js'
import { EXAM_ID, getTestFormat } from './examConfig.js'
import { shuffleOptions } from './questionSelection.js'
import { TEST_SELECTION_STATUS } from './testSelection.js'
import { buildTestResult } from './testScoring.js'
import { SUBMISSION_REASON, getDeadline, isTimeExpired, minutesToMs } from './testTimer.js'

export { SUBMISSION_REASON }

// stages of a timed test
export const TEST_STATUS = Object.freeze({
  ACTIVE: 'active',
  SUBMITTED: 'submitted',
  ABANDONED: 'abandoned',
})

// give each test an ID even in browsers without randomUUID
export function createTestId(cryptoObject = globalThis.crypto) {
  if (typeof cryptoObject?.randomUUID === 'function') return cryptoObject.randomUUID()
  return `test-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

// reject invalid times before starting or submitting a test
function checkTimestamp(now) {
  if (!Number.isFinite(now)) throw new TypeError(`A timestamp in milliseconds is needed, got ${now}.`)
}

// check the selected questions against the test format
export function createTestSession(prepared, { now, testId = createTestId(), randomFunction = Math.random } = {}) {
  checkTimestamp(now)

  const { scope, formatId, selection } = prepared
  const format = getTestFormat(formatId)
  if (!format) throw new Error(`Unknown test format: ${formatId}`)
  if (selection?.status !== TEST_SELECTION_STATUS.READY) {
    throw new Error('A test can only start from a ready question selection.')
  }
  if (selection.questions.length !== format.questionCount) {
    throw new Error(
      `${format.name} needs ${format.questionCount} questions, but ${selection.questions.length} were selected.`,
    )
  }

  // set up the clock and shuffle each set of choices once
  const durationMs = minutesToMs(format.durationMinutes)

  return {
    testId,
    examId: EXAM_ID,
    scope,
    formatId: format.id,
    durationMs,
    questions: selection.questions.map((question) => shuffleOptions(question, randomFunction)),
    reusedQuestionIds: [...selection.reusedQuestionIds],
    selections: {},
    markedForReview: [],
    currentIndex: 0,
    startedAt: now,
    deadline: getDeadline(now, durationMs),
    status: TEST_STATUS.ACTIVE,
    submission: null,
    result: null,
  }
}

// check whether the student can still change the test
export function isTestActive(session) {
  return session.status === TEST_STATUS.ACTIVE
}

// get the question at the current position
export function getCurrentQuestion(session) {
  return session.questions[session.currentIndex] ?? null
}

function findQuestion(session, questionId) {
  return session.questions.find((question) => question.id === questionId) ?? null
}

export function getSelectedOptionIds(session, questionId) {
  return session.selections[questionId] ?? []
}

// count a question as answered only when the selection is complete
export function isQuestionAnswered(session, questionId) {
  const question = findQuestion(session, questionId)
  return Boolean(question) && hasRequiredSelections(question, getSelectedOptionIds(session, questionId))
}

export function isMarkedForReview(session, questionId) {
  return session.markedForReview.includes(questionId)
}

// collect the details for one question in the navigator
export function getQuestionStatus(session, index) {
  const question = session.questions[index]
  if (!question) return null

  return {
    index,
    questionNumber: index + 1,
    questionId: question.id,
    isAnswered: isQuestionAnswered(session, question.id),
    isMarkedForReview: isMarkedForReview(session, question.id),
    isCurrent: index === session.currentIndex,
  }
}

// count answered and marked questions separately
export function getProgressCounts(session) {
  const total = session.questions.length
  const answered = session.questions.filter((question) => isQuestionAnswered(session, question.id)).length

  return {
    total,
    answered,
    unanswered: total - answered,
    markedForReview: session.markedForReview.length,
  }
}

// update the answer without going over the selection limit
export function selectTestOption(session, optionId) {
  const question = getCurrentQuestion(session)
  if (!isTestActive(session) || !question) return session
  if (!question.options.some((option) => option.id === optionId)) return session

  const updated = getUpdatedSelection(question, getSelectedOptionIds(session, question.id), optionId)
  if (updated.length > question.required_selections) return session

  return setSelection(session, question.id, updated)
}

// clear just the current answer
export function clearSelection(session) {
  const question = getCurrentQuestion(session)
  if (!isTestActive(session) || !question) return session
  if (getSelectedOptionIds(session, question.id).length === 0) return session

  return setSelection(session, question.id, [])
}

// drop empty answers from the saved selections
function setSelection(session, questionId, optionIds) {
  const { [questionId]: ignoredSelection, ...otherSelections } = session.selections
  const selections = optionIds.length > 0 ? { ...otherSelections, [questionId]: optionIds } : otherSelections
  return { ...session, selections }
}

// add or remove a review flag without changing the answer
export function toggleMarkForReview(session, questionId = getCurrentQuestion(session)?.id) {
  if (!isTestActive(session) || !findQuestion(session, questionId)) return session

  const markedForReview = isMarkedForReview(session, questionId)
    ? session.markedForReview.filter((id) => id !== questionId)
    : [...session.markedForReview, questionId]

  return { ...session, markedForReview }
}

// check the navigation limits while the test is active
export function canGoToPreviousQuestion(session) {
  return isTestActive(session) && session.currentIndex > 0
}

export function canGoToNextQuestion(session) {
  return isTestActive(session) && session.currentIndex < session.questions.length - 1
}

// jump to a valid question without requiring an answer first
export function goToQuestion(session, index) {
  if (!isTestActive(session)) return session
  if (!Number.isInteger(index) || index < 0 || index >= session.questions.length) return session
  if (index === session.currentIndex) return session

  return { ...session, currentIndex: index }
}

export function goToNextQuestion(session) {
  return goToQuestion(session, session.currentIndex + 1)
}

export function goToPreviousQuestion(session) {
  return goToQuestion(session, session.currentIndex - 1)
}

// prevent a second submission and score the finished test
export function submitTest(session, { now, reason = SUBMISSION_REASON.MANUAL } = {}) {
  if (!isTestActive(session)) return session
  checkTimestamp(now)
  if (!Object.values(SUBMISSION_REASON).includes(reason)) {
    throw new Error(`Unknown submission reason: ${reason}`)
  }

  // count a late submit click as time expired
  const recordedReason = isTimeExpired(session.deadline, now) ? SUBMISSION_REASON.TIME_EXPIRED : reason
  const submittedSession = {
    ...session,
    status: TEST_STATUS.SUBMITTED,
    submission: { reason: recordedReason, submittedAt: now },
  }

  return { ...submittedSession, result: buildTestResult(submittedSession) }
}

// leave an active test without scoring it
export function abandonTest(session) {
  if (!isTestActive(session)) return session
  return { ...session, status: TEST_STATUS.ABANDONED }
}

// collect the question IDs and cycle details for a submitted test
export function getHistoryCommitDetails(session) {
  if (session.status !== TEST_STATUS.SUBMITTED) return null

  return {
    scope: session.scope,
    questionIds: session.questions.map((question) => question.id),
    startsNewCycle: session.reusedQuestionIds.length > 0,
    commitKey: session.testId,
  }
}
