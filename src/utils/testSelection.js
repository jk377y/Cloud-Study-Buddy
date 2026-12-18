import { DOMAIN_WEIGHTS } from './examConfig.js'
import {
  ALL_DOMAINS,
  createEmptyModeHistory,
  getScopeQuestions,
  getUnseenQuestions,
} from './questionHistory.js'
import { allocateByWeight, pickRandomQuestions } from './questionSelection.js'
import { shuffle } from './shuffle.js'

// possible outcomes when picking a test
export const TEST_SELECTION_STATUS = Object.freeze({
  READY: 'ready',
  INSUFFICIENT_QUESTIONS: 'insufficient-questions',
})

// check the requested size before picking questions
function checkQuestionCount(questionCount) {
  if (!Number.isInteger(questionCount) || questionCount < 1) {
    throw new RangeError(`A test needs a whole number of questions, got ${questionCount}.`)
  }
}

// sort the pool into domain groups
function groupByDomain(questions) {
  const groups = {}
  for (const question of questions) {
    if (!groups[question.domain]) groups[question.domain] = []
    groups[question.domain].push(question)
  }
  return groups
}

// count how many questions each domain can supply
function countByDomain(questions) {
  const counts = {}
  for (const question of questions) counts[question.domain] = (counts[question.domain] ?? 0) + 1
  return counts
}

// check whether the pool can fill a test and whether repeats are needed
export function getTestAvailability({ bank, scope, questionCount, history = createEmptyModeHistory() }) {
  checkQuestionCount(questionCount)

  const availableCount = getScopeQuestions(bank, scope).length
  const unseenCount = getUnseenQuestions(history, bank, scope).length
  const canStart = availableCount >= questionCount

  return {
    canStart,
    requiredCount: questionCount,
    availableCount,
    shortage: canStart ? 0 : questionCount - availableCount,
    unseenCount,
    needsReuse: canStart && unseenCount < questionCount,
  }
}

// check the available questions for each test format
export function getFormatAvailability({ bank, scope, formats, history = createEmptyModeHistory() }) {
  return formats.map((format) => ({
    format,
    ...getTestAvailability({ bank, scope, questionCount: format.questionCount, history }),
  }))
}

// use the exam weights to pick from unseen questions
function pickUnseenOnly(unseenQuestions, questionCount, scope, weights, randomFunction) {
  if (scope !== ALL_DOMAINS) return pickRandomQuestions(unseenQuestions, questionCount, randomFunction)

  const unseenByDomain = groupByDomain(unseenQuestions)
  const allocation = allocateByWeight(questionCount, weights, countByDomain(unseenQuestions), {
    randomFunction,
  })

  return Object.keys(unseenByDomain).flatMap((domain) =>
    pickRandomQuestions(unseenByDomain[domain], allocation[domain], randomFunction),
  )
}

// fill the remaining spots with previously seen questions
function pickReusedQuestions(scopeQuestions, unseenQuestions, questionCount, scope, weights, randomFunction) {
  const unseenIds = new Set(unseenQuestions.map((question) => question.id))
  const previouslySeen = scopeQuestions.filter((question) => !unseenIds.has(question.id))
  const fillCount = questionCount - unseenQuestions.length

  if (scope !== ALL_DOMAINS) return pickRandomQuestions(previouslySeen, fillCount, randomFunction)

  // reserve every unseen question before balancing the rest
  const unseenCounts = countByDomain(unseenQuestions)
  const seenByDomain = groupByDomain(previouslySeen)
  const allocation = allocateByWeight(questionCount, weights, countByDomain(scopeQuestions), {
    minimums: unseenCounts,
    randomFunction,
  })

  return Object.keys(seenByDomain).flatMap((domain) =>
    pickRandomQuestions(seenByDomain[domain], allocation[domain] - (unseenCounts[domain] ?? 0), randomFunction),
  )
}

// build a full test or explain why it cannot start
export function selectTestQuestions({
  bank,
  scope,
  questionCount,
  history = createEmptyModeHistory(),
  weights = DOMAIN_WEIGHTS,
  randomFunction = Math.random,
}) {
  const availability = getTestAvailability({ bank, scope, questionCount, history })

  if (!availability.canStart) {
    return {
      status: TEST_SELECTION_STATUS.INSUFFICIENT_QUESTIONS,
      questions: [],
      reusedQuestionIds: [],
      requestedCount: questionCount,
      availableCount: availability.availableCount,
      shortage: availability.shortage,
    }
  }

  const scopeQuestions = getScopeQuestions(bank, scope)
  const unseenQuestions = getUnseenQuestions(history, bank, scope)

  let unseenPart
  let reusedPart

  if (unseenQuestions.length >= questionCount) {
    unseenPart = pickUnseenOnly(unseenQuestions, questionCount, scope, weights, randomFunction)
    reusedPart = []
  } else {
    unseenPart = unseenQuestions
    reusedPart = pickReusedQuestions(scopeQuestions, unseenQuestions, questionCount, scope, weights, randomFunction)
  }

  // shuffle the test so domains are mixed together
  const questions = shuffle([...unseenPart, ...reusedPart], randomFunction)

  return {
    status: TEST_SELECTION_STATUS.READY,
    questions,
    reusedQuestionIds: reusedPart.map((question) => question.id),
    requestedCount: questionCount,
    availableCount: availability.availableCount,
    domainCounts: countByDomain(questions),
  }
}
