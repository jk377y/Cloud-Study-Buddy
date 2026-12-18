import { ALL_DOMAINS, createEmptyModeHistory, getUnseenQuestions } from './questionHistory.js'
import { UNLIMITED, getAvailableCount, getSessionLength, selectStudyQuestions } from './questionSelection.js'
import { createStudySession } from './studySession.js'

// names shown in the study domain picker
const DOMAIN_NAMES = {
  1: 'Cloud Concepts',
  2: 'Security and Compliance',
  3: 'Cloud Technology and Services',
  4: 'Billing, Pricing, and Support',
}

export const DOMAIN_CHOICES = [ALL_DOMAINS, 1, 2, 3, 4]

// available lengths for a study round
export const LENGTH_CHOICES = [
  { value: 10, label: '10 questions' },
  { value: 20, label: '20 questions' },
  { value: 50, label: '50 questions' },
  { value: UNLIMITED, label: 'Unlimited' },
]

// get the name of the selected domain or the whole bank
export function getScopeLabel(scope) {
  if (scope === ALL_DOMAINS) return 'All Domains'
  return `Domain ${scope}: ${DOMAIN_NAMES[scope] ?? 'Unknown domain'}`
}

// choose the singular or plural question label
export function formatQuestionCount(count) {
  return `${count} ${count === 1 ? 'question' : 'questions'}`
}

// check whether unseen questions can fill an even mix
function isAllDomainsLessBalanced(bank, history, requestedCount, sessionLength) {
  if (requestedCount === UNLIMITED) return false

  const domains = [...new Set(bank.map((question) => question.domain))]
  if (domains.length < 2) return false

  const unseenQuestions = getUnseenQuestions(history, bank, ALL_DOMAINS)
  if (sessionLength > unseenQuestions.length) return false

  const evenShare = Math.floor(sessionLength / domains.length)
  return domains.some(
    (domain) => unseenQuestions.filter((question) => question.domain === domain).length < evenShare,
  )
}

// build the counts and notices for study setup
export function getSetupInfo({ bank, history, scope, requestedCount }) {
  const scopeLabel = getScopeLabel(scope)
  const availableCount = getAvailableCount(bank, scope)
  const sessionLength = getSessionLength(requestedCount, availableCount)
  const isEmpty = availableCount === 0
  const isLimited = requestedCount !== UNLIMITED
  const isShorter = !isEmpty && isLimited && sessionLength < requestedCount

  let lengthText = null
  if (!isEmpty && !isShorter) {
    lengthText = isLimited
      ? `This session will have ${formatQuestionCount(sessionLength)}.`
      : `Unlimited uses every available question once, in random order: ${formatQuestionCount(sessionLength)}.`
  }

  return {
    scopeLabel,
    availableCount,
    sessionLength,
    isEmpty,
    isShorter,
    canStart: !isEmpty,
    availableText: `${formatQuestionCount(availableCount)} available in ${scopeLabel}`,
    lengthText,
    emptyMessage: isEmpty
      ? `There are no questions available for ${scopeLabel} yet, so a session can't start. Choose a different domain.`
      : null,
    shortfallMessage: isShorter
      ? `You asked for ${formatQuestionCount(requestedCount)}, but only ${availableCount} ${availableCount === 1 ? 'is' : 'are'} available in ${scopeLabel}. This session will have ${formatQuestionCount(sessionLength)}.`
      : null,
    balanceMessage:
      scope === ALL_DOMAINS && !isEmpty && isAllDomainsLessBalanced(bank, history, requestedCount, sessionLength)
        ? "Some domains have fewer questions you haven't seen yet, so this session may include fewer from them. You can still start."
        : null,
  }
}

let preparedSessionCount = 0

// pick questions and start a regular study round
export function prepareStudySession({
  bank,
  history,
  scope,
  requestedCount,
  randomFunction = Math.random,
}) {
  const selection = selectStudyQuestions({ bank, scope, requestedCount, history, randomFunction })
  const session = createStudySession(selection, { randomFunction })
  preparedSessionCount += 1
  return { session, scope, requestedCount, sessionId: `study-session-${preparedSessionCount}` }
}

// build a separate round from the missed question IDs
export function prepareMissedPractice(bank, missedIds, randomFunction = Math.random) {
  const ids = new Set(missedIds)
  const pool = bank.filter(question => ids.has(question.id))
  if (!pool.length) return null

  // shuffle missed questions without restarting a study cycle
  const prepared = prepareStudySession({
    bank: pool,
    history: createEmptyModeHistory(),
    scope: ALL_DOMAINS,
    requestedCount: pool.length,
    randomFunction,
  })
  return { ...prepared, missedPractice: true }
}
