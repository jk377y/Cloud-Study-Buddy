import {
  TEST_MODE,
  commitTestHistory,
  createHistories,
  recordDisplayedQuestion,
  updateModeHistory,
} from './questionHistory.js'

// tell the caller whether this test was already saved
export const TEST_COMMIT_STATUS = Object.freeze({
  COMMITTED: 'committed',
  ALREADY_COMMITTED: 'already-committed',
})

const emptyProgress = () => ({ studyAttempts: [], testResults: [] })

// share question history and progress across pages
export function createQuestionHistoryStore(initialHistories = createHistories(), storage) {
  let histories = storage?.histories ?? initialHistories
  let progress = storage?.progress ?? emptyProgress()
  let warning = storage?.getWarning() ?? null
  const attemptKeys = new Set()
  const listeners = new Set()

  // ignore repeated displays from React Strict Mode
  const recordedDisplayKeys = new Set()

  // avoid counting a saved test again after reload
  const committedTestKeys = new Set(progress.testResults.map(result => `${TEST_MODE}:${result.testId}`))

  // check the mode before looking up its history
  function getModeHistory(mode) {
    if (!Object.hasOwn(histories, mode)) throw new Error(`Unknown history mode: ${mode}`)
    return histories[mode]
  }

  // save changes and notify the screens using this store
  function publish(nextHistories, nextProgress = progress) {
    const historyChanged = histories !== nextHistories
    const progressChanged = progress !== nextProgress
    if (!historyChanged && !progressChanged) return
    histories = nextHistories
    progress = nextProgress
    warning = storage?.save(historyChanged && histories, progressChanged && progress) ?? null
    listeners.forEach(listener => listener())
  }

  // skip updates when the history stayed the same
  function replaceMode(mode, updated) {
    if (histories[mode] === updated) return histories
    return updateModeHistory(histories, mode, () => updated)
  }

  return {
    getStorageWarning: () => warning,
    getProgress: () => progress,

    // reset the in-memory records only after storage clears
    clearHistory() {
      warning = storage?.clear() ?? null
      if (!warning) {
        histories = createHistories()
        progress = emptyProgress()
        recordedDisplayKeys.clear()
        attemptKeys.clear()
        committedTestKeys.clear()
      }
      listeners.forEach(listener => listener())
      return !warning
    },

    // remove retired questions from the seen lists
    reconcileBank(bank) {
      if (!storage || !bank.length) return
      const ids = new Set(bank.map(question => question?.id))
      if (ids.size !== bank.length || ids.has(undefined)) return
      let next = histories
      for (const [mode, history] of Object.entries(histories)) {
        const seen = history.seen.filter(id => ids.has(id))
        const seenBeforeRestart = history.seenBeforeRestart.filter(id => ids.has(id))
        if (seen.length !== history.seen.length || seenBeforeRestart.length !== history.seenBeforeRestart.length) {
          next = updateModeHistory(next, mode, () => ({ seen, seenBeforeRestart }))
        }
      }
      publish(next)
    },

    // count each checked question once per session
    recordStudyAttempt(sessionId, attempt) {
      const key = `${sessionId}:${attempt.questionId}`
      if (attemptKeys.has(key)) return
      attemptKeys.add(key)
      publish(histories, { ...progress, studyAttempts: [...progress.studyAttempts, attempt] })
    },

    getHistories() {
      return histories
    },

    getModeHistory,

    // let a screen stop listening when it closes
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    // record a question the first time it appears in a round
    recordQuestionDisplayed(mode, { bank, scope, details, displayKey }) {
      const currentHistory = getModeHistory(mode)
      if (!details) return false

      if (displayKey !== undefined) {
        const fullKey = `${mode}:${displayKey}`
        if (recordedDisplayKeys.has(fullKey)) return false
        recordedDisplayKeys.add(fullKey)
      }

      const updatedHistory = recordDisplayedQuestion(
        currentHistory,
        bank,
        scope,
        details.question.id,
        details,
      )

      publish(replaceMode(mode, updatedHistory))
      return true
    },

    // save the test result and question history together
    commitSubmittedTest(mode, { bank, scope, questionIds, startsNewCycle = false, commitKey, result }) {
      const currentHistory = getModeHistory(mode)

      if (commitKey === undefined || commitKey === null || commitKey === '') {
        throw new Error('commitSubmittedTest needs the test ID as its commitKey.')
      }

      if (result && result.testId !== commitKey) throw new Error('The result belongs to another test.')

      // skip retries for a test we already recorded
      const fullKey = `${mode}:${commitKey}`
      if (committedTestKeys.has(fullKey)) return TEST_COMMIT_STATUS.ALREADY_COMMITTED

      const updatedHistory = commitTestHistory(currentHistory, bank, scope, questionIds, { startsNewCycle })
      const nextProgress = result
        ? { ...progress, testResults: [...progress.testResults, result] }
        : progress
      committedTestKeys.add(fullKey)
      publish(replaceMode(mode, updatedHistory), nextProgress)
      return TEST_COMMIT_STATUS.COMMITTED
    },
  }
}
