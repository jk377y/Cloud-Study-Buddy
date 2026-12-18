import { ALL_DOMAINS } from './questionHistory.js'
import { DOMAIN_CHOICES } from './studySetup.js'
import { calculatePercentage } from './testScoring.js'

// calculate accuracy from completed answers
function accuracy(correct, total) {
  return total ? calculatePercentage(correct, total) : null
}

// group study attempts into dashboard totals
export function getStudyStats(attempts) {
  const rows = DOMAIN_CHOICES.filter(domain => domain !== ALL_DOMAINS)
    .map(domain => ({ domain, total: 0, correct: 0 }))
  let correct = 0
  for (const attempt of attempts) {
    const row = rows.find(item => item.domain === attempt.domain)
    row.total++
    if (attempt.isCorrect) {
      row.correct++
      correct++
    }
  }
  return {
    total: attempts.length,
    correct,
    accuracy: accuracy(correct, attempts.length),
    byDomain: rows.map(row => ({ ...row, accuracy: accuracy(row.correct, row.total) })),
  }
}

// find missed questions still available for practice
export function getActiveMissedIds(attempts, bank) {
  const published = new Set(bank.map(question => question.id))
  // only the latest checked answer decides if a question still needs practice
  const missed = new Set()
  for (const { questionId, isCorrect } of attempts) {
    if (isCorrect) missed.delete(questionId)
    else if (published.has(questionId)) missed.add(questionId)
  }
  return [...missed]
}

// get the latest test results for the dashboard
export function getRecentTests(results) {
  // show the last saved test first when timestamps match
  return [...results].reverse().sort((a, b) => b.submittedAt - a.submittedAt).slice(0, 5)
}
