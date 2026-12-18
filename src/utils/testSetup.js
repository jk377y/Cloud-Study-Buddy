import { TEST_FORMATS, getTestFormat } from './examConfig.js'
import { createEmptyModeHistory } from './questionHistory.js'
import { formatQuestionCount, getScopeLabel } from './studySetup.js'
import { TEST_SELECTION_STATUS, getFormatAvailability, selectTestQuestions } from './testSelection.js'
import { createTestId } from './testSession.js'

// initial choice on the test setup screen
export const DEFAULT_FORMAT_ID = TEST_FORMATS[0].id

// format the time limit for display
export function formatMinutes(minutes) {
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
}

// show the length and time limit together
export function getFormatSummary(format) {
  return `${formatQuestionCount(format.questionCount)}, ${formatMinutes(format.durationMinutes)}`
}

// work out which formats the selected pool can support
export function getTestSetupInfo({ bank, history = createEmptyModeHistory(), scope, formatId }) {
  const format = getTestFormat(formatId)
  if (!format) throw new Error(`Unknown test format: ${formatId}`)

  const scopeLabel = getScopeLabel(scope)
  const formats = getFormatAvailability({ bank, scope, formats: TEST_FORMATS, history })
  const selected = formats.find((entry) => entry.format.id === format.id)
  const { canStart, availableCount, unseenCount, needsReuse } = selected

  let shortageMessage = null
  if (!canStart) {
    const has = availableCount === 0 ? 'has no questions yet' : `has only ${formatQuestionCount(availableCount)}`
    shortageMessage =
      `${format.name} needs ${formatQuestionCount(format.questionCount)}, but ${scopeLabel} ${has}. ` +
      'Tests are never shortened, so choose a shorter format or a different domain.'
  }

  return {
    scopeLabel,
    formats,
    selected,
    canStart,
    availableText: `${formatQuestionCount(availableCount)} available in ${scopeLabel}`,
    lengthText: canStart
      ? `This test has ${formatQuestionCount(format.questionCount)} and a ${format.durationMinutes}-minute time limit. ` +
        'The timer starts when the first question appears.'
      : null,
    shortageMessage,
    reuseMessage: needsReuse
      ? `You have already seen most of the questions in ${scopeLabel} in Test Mode. ` +
        `This test includes all ${unseenCount} you haven't seen yet, and the rest are questions you've seen before.`
      : null,
  }
}

// prepare the questions before starting the clock
export function prepareTest({
  bank,
  history = createEmptyModeHistory(),
  scope,
  formatId,
  randomFunction = Math.random,
  testId = createTestId(),
}) {
  const format = getTestFormat(formatId)
  if (!format) throw new Error(`Unknown test format: ${formatId}`)

  const selection = selectTestQuestions({
    bank,
    scope,
    questionCount: format.questionCount,
    history,
    randomFunction,
  })
  if (selection.status !== TEST_SELECTION_STATUS.READY) {
    throw new Error(`${format.name} can't start for ${getScopeLabel(scope)}: not enough questions.`)
  }

  return { testId, scope, formatId: format.id, selection }
}
