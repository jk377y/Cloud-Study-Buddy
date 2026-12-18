export const ALL_DOMAINS = 'all'

export const STUDY_MODE = 'study'
export const TEST_MODE = 'test'

// start with no questions seen in this mode
export function createEmptyModeHistory() {
  return { seen: [], seenBeforeRestart: [] }
}

// track study and test questions separately
export function createHistories() {
  return {
    [STUDY_MODE]: createEmptyModeHistory(),
    [TEST_MODE]: createEmptyModeHistory(),
  }
}

// update one mode and keep the other history intact
export function updateModeHistory(histories, mode, update) {
  return { ...histories, [mode]: update(histories[mode]) }
}

// collect unique questions for one domain or the whole bank
export function getScopeQuestions(bank, scope) {
  const knownIds = new Set()
  const scopeQuestions = []

  for (const question of bank) {
    if (scope !== ALL_DOMAINS && question.domain !== scope) continue
    if (knownIds.has(question.id)) continue
    knownIds.add(question.id)
    scopeQuestions.push(question)
  }

  return scopeQuestions
}

// include earlier domain visits when checking the whole bank
function getSeenIdsForScope(modeHistory, scope) {
  const seenIds = new Set(modeHistory.seen)

  if (scope === ALL_DOMAINS) {
    for (const id of modeHistory.seenBeforeRestart) seenIds.add(id)
  }

  return seenIds
}

// find questions left in this cycle
export function getUnseenQuestions(modeHistory, bank, scope) {
  const seenIds = getSeenIdsForScope(modeHistory, scope)
  return getScopeQuestions(bank, scope).filter((question) => !seenIds.has(question.id))
}

// check whether the selected pool has run out
export function isScopeExhausted(modeHistory, bank, scope) {
  return (
    getScopeQuestions(bank, scope).length > 0 &&
    getUnseenQuestions(modeHistory, bank, scope).length === 0
  )
}

// record each question only once per cycle
export function markQuestionSeen(modeHistory, questionId) {
  if (modeHistory.seen.includes(questionId)) return modeHistory
  return { ...modeHistory, seen: [...modeHistory.seen, questionId] }
}

function uniqueIds(ids) {
  return [...new Set(ids)]
}

// restart the selected pool and keep questions already shown this round
export function startNewCycle(modeHistory, bank, scope, alreadyShownIds = []) {
  const scopeIds = new Set(getScopeQuestions(bank, scope).map((question) => question.id))
  const shownInScope = alreadyShownIds.filter((id) => scopeIds.has(id))

  if (scope === ALL_DOMAINS) {
    return { seen: uniqueIds(shownInScope), seenBeforeRestart: [] }
  }

  // remember earlier domain visits until the full bank restarts
  const seenInScope = modeHistory.seen.filter((id) => scopeIds.has(id))
  const seenElsewhere = modeHistory.seen.filter((id) => !scopeIds.has(id))

  return {
    seen: uniqueIds([...seenElsewhere, ...shownInScope]),
    seenBeforeRestart: uniqueIds([...modeHistory.seenBeforeRestart, ...seenInScope]),
  }
}

// update history when a study question appears
export function recordDisplayedQuestion(modeHistory, bank, scope, questionId, options = {}) {
  const { startsNewCycle = false, alreadyShownIds = [] } = options

  const historyForThisCycle = startsNewCycle
    ? startNewCycle(modeHistory, bank, scope, alreadyShownIds)
    : modeHistory

  return markQuestionSeen(historyForThisCycle, questionId)
}

// record the questions from a submitted test together
export function commitTestHistory(modeHistory, bank, scope, questionIds, { startsNewCycle = false } = {}) {
  if (startsNewCycle) return startNewCycle(modeHistory, bank, scope, questionIds)

  const scopeIds = new Set(getScopeQuestions(bank, scope).map((question) => question.id))
  return questionIds
    .filter((id) => scopeIds.has(id))
    .reduce((history, id) => markQuestionSeen(history, id), modeHistory)
}
