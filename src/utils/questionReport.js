import { getScopeLabel } from './studySetup.js'

// choices for the issue category menu
export const ISSUE_TYPES = [
  'Incorrect answer',
  'Incorrect explanation',
  'Confusing wording',
  'Outdated information',
  'Other',
]

export const NEW_ISSUE_URL = 'https://github.com/jk377y/Cloud-Study-Buddy/issues/new'

// fill in a GitHub issue using the question and the student report
export function buildQuestionReportUrl({ id, domain, question }, issueType, description) {
  if (!ISSUE_TYPES.includes(issueType) || !description.trim()) return null

  // keep answers and saved progress out of the GitHub link
  const url = new URL(NEW_ISSUE_URL)
  url.searchParams.set('title', `Question ${id} — ${issueType}`)
  url.searchParams.set('body', [
    `**Question ID:** ${id}`,
    `**Domain:** ${getScopeLabel(domain)}`,
    `**Issue type:** ${issueType}`,
    '### Question',
    question,
    '### Description',
    description.trim(),
  ].join('\n\n'))
  return url.href
}
