import { EXAM_ID, getTestFormat } from '../utils/examConfig.js'
import { ALL_DOMAINS } from '../utils/questionHistory.js'
import { SUBMISSION_REASON, minutesToMs } from '../utils/testTimer.js'

// keep past attempts even if a question leaves the bank
const isId = id => typeof id === 'string' && /^[1-4][0-9]{5}$/.test(id)
const isText = value => typeof value === 'string' && value.length > 0
const isList = (items, valid) => Array.isArray(items) && items.every(valid)
const unique = items => new Set(items).size === items.length
const ids = items => isList(items, isId) && unique(items)
const domain = value => [1, 2, 3, 4].includes(value)

// check the saved question lists for both modes
export function isHistory(value) {
  return value != null && Object.keys(value).length === 2 &&
    [value.study, value.test].every(mode => ids(mode?.seen) && ids(mode.seenBeforeRestart))
}

// check the details of one saved answer
function isResponse(entry) {
  return isId(entry?.questionId) && entry.domain === Number(entry.questionId[0]) &&
    typeof entry.isCorrect === 'boolean' && isList(entry.selectedOptionIds, isText) &&
    unique(entry.selectedOptionIds) && entry.selectedOptionIds.length <= 3
}

// check the totals in a saved score summary
function isSummary(row) {
  return ['total', 'correct', 'incorrect', 'unanswered', 'percentage'].every(key =>
    Number.isSafeInteger(row?.[key]) && row[key] >= 0
  ) && row.correct + row.incorrect + row.unanswered === row.total && row.percentage <= 100
}

// validate a saved test against its exam format
function isResult(result) {
  const format = getTestFormat(result?.formatId)
  if (!format || !isText(result.testId) || result.examId !== EXAM_ID) return false
  const count = format.questionCount
  return (result.scope === ALL_DOMAINS || domain(result.scope)) &&
    result.durationMs === minutesToMs(format.durationMinutes) &&
    Number.isFinite(result.startedAt) && Number.isFinite(result.submittedAt) &&
    Number.isFinite(result.elapsedMs) && result.elapsedMs >= 0 && result.elapsedMs <= result.durationMs &&
    Object.values(SUBMISSION_REASON).includes(result.submissionReason) &&
    ids(result.questionIds) && result.questionIds.length === count &&
    ids(result.markedForReviewIds) && result.markedForReviewIds.every(id => result.questionIds.includes(id)) &&
    Array.isArray(result.questions) && result.questions.length === count &&
    result.questions.every((entry, index) => isResponse(entry) && typeof entry.isAnswered === 'boolean' &&
      (!entry.isCorrect || entry.isAnswered) && (!entry.isAnswered || entry.selectedOptionIds.length > 0) &&
      (result.scope === ALL_DOMAINS || entry.domain === result.scope) &&
      entry.questionId === result.questionIds[index]) &&
    isSummary(result.totals) && result.totals.total === count &&
    isList(result.byDomain, row => domain(row?.domain) && isSummary(row)) &&
    unique(result.byDomain.map(row => row.domain)) &&
    result.byDomain.reduce((sum, row) => sum + row.total, 0) === count
}

// check study attempts and test results before using saved progress
export function isProgress(value) {
  return isList(value?.studyAttempts, entry => isResponse(entry) && entry.selectedOptionIds.length > 0) &&
    isList(value.testResults, isResult) && unique(value.testResults.map(result => result.testId))
}
