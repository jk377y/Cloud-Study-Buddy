export const EXAM_ID = 'CLF-C02'

// share of the exam covered by each domain
export const DOMAIN_WEIGHTS = Object.freeze({
  1: 24,
  2: 30,
  3: 34,
  4: 12,
})

// question counts and time limits for each practice test
export const TEST_FORMATS = Object.freeze([
  Object.freeze({
    id: 'quick',
    name: 'Quick Practice',
    durationMinutes: 10,
    questionCount: 7,
    isExamLength: false,
    label: null,
    description: null,
    disclaimer: null,
  }),
  Object.freeze({
    id: 'standard',
    name: 'Standard Practice',
    durationMinutes: 30,
    questionCount: 20,
    isExamLength: false,
    label: null,
    description: null,
    disclaimer: null,
  }),
  Object.freeze({
    id: 'full-exam',
    name: 'Full Exam Simulation',
    durationMinutes: 90,
    questionCount: 65,
    isExamLength: true,
    label: 'Exam-length',
    description: "Matches the official CLF-C02 exam's question count and time limit.",
    disclaimer:
      'The questions and the practice score are independent of AWS. This is not official exam content or an official AWS score.',
  }),
])

// look up the format chosen on the setup screen
export function getTestFormat(formatId) {
  return TEST_FORMATS.find((format) => format.id === formatId) ?? null
}
