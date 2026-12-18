// domain files included in the question bank
const DOMAIN_NUMBERS = [1, 2, 3, 4]

const loadedQuestionsByDomain = new Map()

// build the file path from the app base URL
function getQuestionFileUrl(domain) {
  return `${import.meta.env.BASE_URL}questions/domain-${domain}.json`
}

// load one domain and reuse it on later visits
export async function loadQuestionsForDomain(domain) {
  if (!DOMAIN_NUMBERS.includes(domain)) {
    throw new Error(`Domain ${domain} does not exist. Choose a domain from 1 to 4.`)
  }

  if (loadedQuestionsByDomain.has(domain)) {
    return loadedQuestionsByDomain.get(domain)
  }

  const couldNotLoadMessage = `Could not load the Domain ${domain} questions.`

  let response
  try {
    response = await fetch(getQuestionFileUrl(domain))
  } catch {
    throw new Error(`${couldNotLoadMessage} Check your internet connection and try again.`)
  }

  // handle failed downloads before reading the response
  if (!response.ok) {
    throw new Error(`${couldNotLoadMessage} The server responded with status ${response.status}.`)
  }

  let questions
  try {
    questions = await response.json()
  } catch {
    throw new Error(`${couldNotLoadMessage} The question file could not be read.`)
  }

  // check that the file contains a list before caching it
  if (!Array.isArray(questions)) {
    throw new Error(`${couldNotLoadMessage} The question file has an unexpected format.`)
  }

  loadedQuestionsByDomain.set(domain, questions)
  return questions
}

// load the domains together and combine their questions
export async function loadAllQuestions() {
  const questionsByDomain = await Promise.all(DOMAIN_NUMBERS.map(loadQuestionsForDomain))
  return questionsByDomain.flat()
}

// force the next request to read fresh files
export function clearQuestionCache() {
  loadedQuestionsByDomain.clear()
}
