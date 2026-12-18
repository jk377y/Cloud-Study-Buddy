import { evaluateAnswer, hasRequiredSelections } from './answerEvaluation.js'
import { getElapsedMs } from './testTimer.js'

// round the score to a whole percent
export function calculatePercentage(correctCount, totalCount) {
  if (totalCount <= 0) return 0
  return Math.round((correctCount * 100) / totalCount)
}

// protect the finished result and its nested data from changes
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}

// count correct and unanswered questions for a group
function countResults(questionResults) {
  const total = questionResults.length
  const correct = questionResults.filter((result) => result.isCorrect).length
  const unanswered = questionResults.filter((result) => !result.isAnswered).length

  return {
    total,
    correct,
    incorrect: total - correct - unanswered,
    unanswered,
    percentage: calculatePercentage(correct, total),
  }
}

// keep partial selections for review but count them as unanswered
function scoreQuestion(question, selections) {
  const evaluation = evaluateAnswer(question, selections[question.id] ?? [])
  const isAnswered = hasRequiredSelections(question, evaluation.selectedOptionIds)

  return {
    questionId: question.id,
    domain: question.domain,
    selectedOptionIds: evaluation.selectedOptionIds,
    isAnswered,
    isCorrect: isAnswered && evaluation.isCorrect,
  }
}

// calculate the overall score and each domain score
export function scoreTest(session) {
  const questionResults = session.questions.map((question) => scoreQuestion(question, session.selections))

  const domains = [...new Set(questionResults.map((result) => result.domain))].sort((a, b) => a - b)
  const byDomain = domains.map((domain) => ({
    domain,
    ...countResults(questionResults.filter((result) => result.domain === domain)),
  }))

  return { questions: questionResults, totals: countResults(questionResults), byDomain }
}

// combine scores and timing details for the results screen
export function buildTestResult(session) {
  if (!session.submission) throw new Error('A result can only be built for a submitted test.')

  const { questions, totals, byDomain } = scoreTest(session)

  return deepFreeze({
    testId: session.testId,
    examId: session.examId,
    scope: session.scope,
    formatId: session.formatId,
    durationMs: session.durationMs,
    startedAt: session.startedAt,
    submittedAt: session.submission.submittedAt,
    submissionReason: session.submission.reason,
    elapsedMs: getElapsedMs(session),
    questionIds: questions.map((result) => result.questionId),
    questions,
    markedForReviewIds: [...session.markedForReview],
    totals,
    byDomain,
  })
}
