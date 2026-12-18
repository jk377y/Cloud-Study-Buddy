import { evaluateAnswer, getUpdatedSelection, hasRequiredSelections } from './answerEvaluation.js'
import { UNLIMITED, shuffleOptions } from './questionSelection.js'

// reasons the study summary can appear
export const END_REASON = {
  COMPLETED: 'completed',
  POOL_EXHAUSTED: 'pool-exhausted',
  ENDED_BY_STUDENT: 'ended-by-student',
  NO_QUESTIONS: 'no-questions',
}

// shuffle the options once so they stay in place during review
export function createStudySession(selection, { randomFunction = Math.random } = {}) {
  const questions = selection.questions.map((question) => shuffleOptions(question, randomFunction))
  const hasQuestions = questions.length > 0

  return {
    questions,
    newCycleStartIndex: selection.newCycleStartIndex,
    requestedCount: selection.requestedCount,
    availableCount: selection.availableCount,
    furthestIndex: 0,
    viewingIndex: 0,
    selections: {},
    attempts: {},
    ended: !hasQuestions,
    endReason: hasQuestions ? null : END_REASON.NO_QUESTIONS,
  }
}

// get the question currently on screen
export function getCurrentQuestion(session) {
  return session.questions[session.viewingIndex] ?? null
}

export function isQuestionChecked(session, questionId) {
  return Object.hasOwn(session.attempts, questionId)
}

// lock checked answers and all answers in a finished session
export function isQuestionLocked(session, questionId) {
  return session.ended || isQuestionChecked(session, questionId)
}

// use the checked answer when revisiting a question
export function getSelectedOptionIds(session, questionId) {
  if (isQuestionChecked(session, questionId)) return session.attempts[questionId].selectedOptionIds
  return session.selections[questionId] ?? []
}

// show feedback only after the student checks the answer
export function getQuestionFeedback(session, questionId) {
  if (!isQuestionChecked(session, questionId)) return null

  const question = session.questions.find((candidate) => candidate.id === questionId)
  return evaluateAnswer(question, session.attempts[questionId].selectedOptionIds)
}

// update the draft answer for the current question
export function selectOption(session, optionId) {
  const question = getCurrentQuestion(session)
  if (!question || isQuestionLocked(session, question.id)) return session
  if (!question.options.some((option) => option.id === optionId)) return session

  const current = session.selections[question.id] ?? []
  const updated = getUpdatedSelection(question, current, optionId)

  return { ...session, selections: { ...session.selections, [question.id]: updated } }
}

// enable checking only for the required number of choices
export function canCheckAnswer(session) {
  const question = getCurrentQuestion(session)
  if (!question || isQuestionLocked(session, question.id)) return false

  return hasRequiredSelections(question, session.selections[question.id] ?? [])
}

// turn the draft answer into a saved attempt
export function checkAnswer(session) {
  if (!canCheckAnswer(session)) return session

  const question = getCurrentQuestion(session)
  const selectedOptionIds = session.selections[question.id]
  const { isCorrect } = evaluateAnswer(question, selectedOptionIds)

  const { [question.id]: ignoredSelection, ...remainingSelections } = session.selections

  const checkedSession = {
    ...session,
    selections: remainingSelections,
    attempts: {
      ...session.attempts,
      [question.id]: {
        questionId: question.id,
        domain: question.domain,
        selectedOptionIds: [...selectedOptionIds],
        isCorrect,
      },
    },
  }

  // finish automatically when every question has been checked
  const everyQuestionChecked = Object.keys(checkedSession.attempts).length === session.questions.length
  if (!everyQuestionChecked) return checkedSession

  return {
    ...checkedSession,
    ended: true,
    endReason: session.requestedCount === UNLIMITED ? END_REASON.POOL_EXHAUSTED : END_REASON.COMPLETED,
  }
}

export function canGoToPreviousQuestion(session) {
  return !session.ended && session.viewingIndex > 0
}

// allow review but require an answer before showing a new question
export function canGoToNextQuestion(session) {
  if (session.ended) return false
  if (session.viewingIndex < session.furthestIndex) return true

  const question = getCurrentQuestion(session)
  const isLastQuestion = session.viewingIndex >= session.questions.length - 1
  return Boolean(question) && isQuestionChecked(session, question.id) && !isLastQuestion
}

// go back without losing the furthest question reached
export function goToPreviousQuestion(session) {
  if (!canGoToPreviousQuestion(session)) return session
  return { ...session, viewingIndex: session.viewingIndex - 1 }
}

// track how far the student has made it through the round
export function goToNextQuestion(session) {
  if (!canGoToNextQuestion(session)) return session

  const nextIndex = session.viewingIndex + 1
  return {
    ...session,
    viewingIndex: nextIndex,
    furthestIndex: Math.max(session.furthestIndex, nextIndex),
  }
}

// end the round early and keep the checked answers
export function endSession(session) {
  if (session.ended) return session
  return { ...session, ended: true, endReason: END_REASON.ENDED_BY_STUDENT }
}

// tell the history tracker which questions came before this one
export function getDisplayDetails(session, index) {
  const question = session.questions[index]
  if (!question) return null

  return {
    question,
    startsNewCycle: index === session.newCycleStartIndex,
    alreadyShownIds: session.questions.slice(0, index).map((shown) => shown.id),
  }
}

// collect checked answers in question order
export function getAttemptRecords(session) {
  return session.questions
    .filter((question) => isQuestionChecked(session, question.id))
    .map((question) => ({ ...session.attempts[question.id] }))
}

// score only the questions the student checked
export function getSessionSummary(session) {
  const attempts = getAttemptRecords(session)
  const correctCount = attempts.filter((attempt) => attempt.isCorrect).length
  const answeredCount = attempts.length
  const hasAnswers = answeredCount > 0

  // pair missed questions with their answers for review
  const missedQuestions = session.questions
    .filter((question) => isQuestionChecked(session, question.id))
    .filter((question) => !session.attempts[question.id].isCorrect)
    .map((question) => ({ question, attempt: { ...session.attempts[question.id] } }))

  return {
    sessionLength: session.questions.length,
    answeredCount,
    correctCount,
    incorrectCount: answeredCount - correctCount,
    hasAnswers,
    percentage: hasAnswers ? Math.round((correctCount / answeredCount) * 100) : null,
    missedQuestions,
    endReason: session.endReason,
  }
}
