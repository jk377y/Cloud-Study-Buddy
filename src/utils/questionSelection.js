import { shuffle } from './shuffle.js'
import { ALL_DOMAINS, getScopeQuestions, getUnseenQuestions } from './questionHistory.js'

// narrow the question pool to one domain
export function filterByDomain(questions, domain) {
  return questions.filter((question) => question.domain === domain)
}

// remove repeated questions before taking a random sample
export function pickRandomQuestions(pool, count, randomFunction = Math.random) {
  const seenIds = new Set()
  const uniqueQuestions = pool.filter((question) => {
    if (seenIds.has(question.id)) return false
    seenIds.add(question.id)
    return true
  })

  return shuffle(uniqueQuestions, randomFunction).slice(0, Math.max(0, count))
}

// shuffle a copy so the original options stay in order
export function shuffleOptions(question, randomFunction = Math.random) {
  return {
    ...question,
    options: shuffle(question.options, randomFunction),
  }
}

export const UNLIMITED = 'unlimited'

// count unique questions in the chosen pool
export function getAvailableCount(bank, scope) {
  return getScopeQuestions(bank, scope).length
}

// limit the session to the questions available
export function getSessionLength(requestedCount, availableCount) {
  if (requestedCount === UNLIMITED) return availableCount

  const requested = Number.isFinite(requestedCount) ? Math.floor(requestedCount) : 0
  return Math.max(0, Math.min(requested, availableCount))
}

// share questions evenly across domains that still have room
export function allocateEvenly(totalCount, capacities, randomFunction = Math.random) {
  const allocation = {}
  let totalCapacity = 0

  for (const [key, capacity] of Object.entries(capacities)) {
    allocation[key] = 0
    totalCapacity += capacity
  }

  const wanted = Number.isFinite(totalCount) ? Math.floor(totalCount) : 0
  let remaining = Math.max(0, Math.min(wanted, totalCapacity))
  let activeKeys = Object.keys(capacities).filter((key) => capacities[key] > 0)

  while (remaining > 0 && activeKeys.length > 0) {
    const baseShare = Math.floor(remaining / activeKeys.length)
    const extraCount = remaining % activeKeys.length
    const keysGettingExtra = new Set(shuffle(activeKeys, randomFunction).slice(0, extraCount))

    for (const key of activeKeys) {
      const share = baseShare + (keysGettingExtra.has(key) ? 1 : 0)
      const given = Math.min(share, capacities[key] - allocation[key])
      allocation[key] += given
      remaining -= given
    }

    activeKeys = activeKeys.filter((key) => allocation[key] < capacities[key])
  }

  return allocation
}

// fill the biggest gaps between the target weights and current counts
export function allocateByWeight(
  totalCount,
  weights,
  capacities,
  { minimums = {}, randomFunction = Math.random } = {},
) {
  const keys = Object.keys(capacities)
  const allocation = {}
  let weightSum = 0
  let totalCapacity = 0
  let allocated = 0

  for (const key of keys) {
    const capacity = Math.max(0, capacities[key])
    allocation[key] = Math.min(Math.max(0, minimums[key] ?? 0), capacity)
    allocated += allocation[key]
    totalCapacity += capacity
    weightSum += weights[key] ?? 0
  }

  const wanted = Number.isFinite(totalCount) ? Math.floor(totalCount) : 0
  const target = Math.min(Math.max(0, wanted), totalCapacity)

  while (allocated < target) {
    let biggestGap = -Infinity
    let furthestBehind = []

    for (const key of keys) {
      if (allocation[key] >= capacities[key]) continue

      // compare weighted shares without rounding
      const gap = wanted * (weights[key] ?? 0) - weightSum * allocation[key]
      if (gap > biggestGap) {
        biggestGap = gap
        furthestBehind = [key]
      } else if (gap === biggestGap) {
        furthestBehind.push(key)
      }
    }

    const chosenKey = furthestBehind[Math.floor(randomFunction() * furthestBehind.length)]
    allocation[chosenKey] += 1
    allocated += 1
  }

  return allocation
}

// balance a mixed round across domains before shuffling
function pickQuestions(pool, count, scope, randomFunction) {
  if (scope !== ALL_DOMAINS) return pickRandomQuestions(pool, count, randomFunction)

  const domains = [...new Set(pool.map((question) => question.domain))]
  const questionsByDomain = {}
  const capacities = {}
  for (const domain of domains) {
    questionsByDomain[domain] = filterByDomain(pool, domain)
    capacities[domain] = questionsByDomain[domain].length
  }

  const allocation = allocateEvenly(count, capacities, randomFunction)
  const picked = domains.flatMap((domain) =>
    pickRandomQuestions(questionsByDomain[domain], allocation[domain], randomFunction),
  )

  return shuffle(picked, randomFunction)
}

// choose a study round using the current question history
export function selectStudyQuestions({
  bank,
  scope,
  requestedCount,
  history,
  randomFunction = Math.random,
}) {
  const scopeQuestions = getScopeQuestions(bank, scope)
  const availableCount = scopeQuestions.length
  const sessionLength = getSessionLength(requestedCount, availableCount)
  const unseenQuestions = getUnseenQuestions(history, bank, scope)

  if (sessionLength <= unseenQuestions.length) {
    return {
      questions: pickQuestions(unseenQuestions, sessionLength, scope, randomFunction),
      newCycleStartIndex: null,
      requestedCount,
      availableCount,
    }
  }

  // use every unseen question before starting the next cycle
  const beforeReset = pickQuestions(unseenQuestions, unseenQuestions.length, scope, randomFunction)
  const usedIds = new Set(beforeReset.map((question) => question.id))
  const newCyclePool = scopeQuestions.filter((question) => !usedIds.has(question.id))
  const afterReset = pickQuestions(
    newCyclePool,
    sessionLength - beforeReset.length,
    scope,
    randomFunction,
  )

  return {
    questions: [...beforeReset, ...afterReset],
    newCycleStartIndex: beforeReset.length,
    requestedCount,
    availableCount,
  }
}
