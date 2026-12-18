import { loadAllQuestions } from './questionService.js'

// give the page either a ready question bank or an error message
export async function loadQuestionBankState(loadQuestions = loadAllQuestions) {
  try {
    const bank = await loadQuestions()
    return { status: 'ready', bank, error: null }
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'The questions could not be loaded. Please try again.'
    return { status: 'error', bank: [], error: message }
  }
}
