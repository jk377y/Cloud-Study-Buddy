// allowed reference sites and question sources
export const ALLOWED_REFERENCE_HOSTS = ['docs.aws.amazon.com', 'aws.amazon.com']

export const ALLOWED_SOURCES = ['original', 'aws-docs-derived', 'licensed']

const QUESTION_TYPES = ['single', 'multiple']

// fields accepted in each question and answer option
const QUESTION_FIELDS = [
  'id',
  'domain',
  'type',
  'topic',
  'source',
  'reference',
  'verified',
  'question',
  'required_selections',
  'options',
]
const OPTION_FIELDS = ['id', 'text', 'is_correct', 'explanation']

const ID_PATTERN = /^[1-4][0-9]{5}$/

// catch references to option positions before shuffling
const POSITION_DEPENDENT_PATTERNS = [
  {
    pattern: /\b(?:[Oo]ptions?|[Aa]nswers?|[Cc]hoices?)\s+\(?[A-F]\)?(?![A-Za-z])/,
    problem: 'refers to an option letter',
  },
  {
    pattern: /\b(?:first|second|third|fourth|fifth|sixth|last)\s+(?:option|answer|choice)\b/i,
    problem: 'refers to an option position',
  },
  {
    pattern: /\b[Bb]oth\s+[A-F]\s+and\s+[A-F](?![A-Za-z])/,
    problem: 'uses a "Both A and B" style answer',
  },
  {
    pattern: /\ball of the above\b/i,
    problem: 'uses an "All of the above" style answer',
  },
]

// check for an object that can hold question fields
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== ''
}

// check the question ID pattern
function isValidIdFormat(id) {
  return typeof id === 'string' && ID_PATTERN.test(id)
}

// identify the question in validation messages
function describeQuestion(question, position) {
  if (isPlainObject(question) && isValidIdFormat(question.id)) {
    return `Question ${question.id}`
  }
  return `Question at position ${position}`
}

// flag extra fields that might be typos
function reportUnknownFields(object, allowedFields, path, report) {
  for (const fieldName of Object.keys(object)) {
    if (!allowedFields.includes(fieldName)) {
      const fullPath = path ? `${path}.${fieldName}` : fieldName
      report(fullPath, 'is not an allowed field')
    }
  }
}

// report missing or blank text
function checkNonEmptyText(value, path, report) {
  if (!isNonEmptyString(value)) {
    report(path, 'must be a non-empty string')
    return false
  }
  return true
}

// flag wording that could break when answers move
function checkPositionDependentText(text, path, report) {
  for (const { pattern, problem } of POSITION_DEPENDENT_PATTERNS) {
    if (pattern.test(text)) {
      report(path, `${problem}, which breaks when answers are shuffled`)
    }
  }
}

// check the question ID against its domain
function checkId(question, report) {
  if (typeof question.id !== 'string') {
    report('id', 'must be a string of six digits')
    return
  }
  if (!ID_PATTERN.test(question.id)) {
    report('id', `must be six digits starting with 1-4 (found "${question.id}")`)
    return
  }
  if (Number.isInteger(question.domain) && question.id[0] !== String(question.domain)) {
    report('id', `starts with ${question.id[0]} but domain is ${question.domain}`)
  }
}

// check for a domain number from one to four
function checkDomain(question, report) {
  const isValidDomain = Number.isInteger(question.domain) && question.domain >= 1 && question.domain <= 4
  if (!isValidDomain) {
    report('domain', 'must be the number 1, 2, 3, or 4')
  }
}

// check the reference link before showing it to students
function checkReference(reference, report) {
  if (!isNonEmptyString(reference)) {
    report('reference', 'must be a URL string')
    return
  }

  let url
  try {
    url = new URL(reference)
  } catch {
    report('reference', `is not a valid URL ("${reference}")`)
    return
  }

  if (url.protocol !== 'https:') {
    report('reference', 'must use https')
  }

  // match the full hostname to reject lookalike links
  if (!ALLOWED_REFERENCE_HOSTS.includes(url.hostname)) {
    report(
      'reference',
      `must point to ${ALLOWED_REFERENCE_HOSTS.join(' or ')} (found "${url.hostname}")`,
    )
  }
}

// check each option and watch for repeated IDs
function checkOptions(question, report) {
  const { options } = question

  if (!Array.isArray(options)) {
    report('options', 'must be an array')
    return null
  }

  const seenOptionIds = new Set()
  let correctCount = 0
  let optionsAreWellFormed = true

  options.forEach((option, index) => {
    const path = `options[${index}]`

    if (!isPlainObject(option)) {
      report(path, 'must be an object')
      optionsAreWellFormed = false
      return
    }

    reportUnknownFields(option, OPTION_FIELDS, path, report)

    if (!checkNonEmptyText(option.id, `${path}.id`, report)) {
      optionsAreWellFormed = false
    } else if (seenOptionIds.has(option.id)) {
      report(`${path}.id`, `is duplicated within this question ("${option.id}")`)
    } else {
      seenOptionIds.add(option.id)
    }

    if (checkNonEmptyText(option.text, `${path}.text`, report)) {
      checkPositionDependentText(option.text, `${path}.text`, report)
    }

    if (checkNonEmptyText(option.explanation, `${path}.explanation`, report)) {
      checkPositionDependentText(option.explanation, `${path}.explanation`, report)
    }

    if (typeof option.is_correct !== 'boolean') {
      report(`${path}.is_correct`, 'must be true or false')
      optionsAreWellFormed = false
    } else if (option.is_correct) {
      correctCount++
    }
  })

  return optionsAreWellFormed ? correctCount : null
}

// check the number of options for this question type
function checkOptionCounts(question, correctCount, report) {
  const optionCount = question.options.length

  if (question.type === 'single') {
    if (optionCount !== 4) {
      report('options', `must contain exactly 4 options for a single-answer question (found ${optionCount})`)
    }
    if (correctCount !== 1) {
      report('options', `must have exactly 1 correct option for a single-answer question (found ${correctCount})`)
    }
  } else if (question.type === 'multiple') {
    if (optionCount < 5 || optionCount > 6) {
      report('options', `must contain 5 or 6 options for a multiple-response question (found ${optionCount})`)
    }
    if (correctCount !== 2 && correctCount !== 3) {
      report('options', `must have exactly 2 or 3 correct options for a multiple-response question (found ${correctCount})`)
    }
  }
}

// compare the required selections with the correct answers
function checkRequiredSelections(question, correctCount, report) {
  if (!Number.isInteger(question.required_selections)) {
    report('required_selections', 'must be a whole number')
    return
  }
  if (question.type === 'multiple' && question.required_selections !== 2 && question.required_selections !== 3) {
    report('required_selections', 'must be 2 or 3 for a multiple-response question')
  }
  if (correctCount !== null && question.required_selections !== correctCount) {
    report(
      'required_selections',
      `is ${question.required_selections} but ${correctCount} options are marked correct`,
    )
  }
}

// check that the prompt tells students how many answers to pick
function checkMultipleSelectionCue(question, report) {
  if (question.type !== 'multiple' || typeof question.question !== 'string') return
  const cue = question.required_selections === 2
    ? '(Select TWO.)'
    : question.required_selections === 3 ? '(Select THREE.)' : null
  if (cue && !question.question.trim().endsWith(cue)) {
    report('question', `must end with "${cue}" for a multiple-response question`)
  }
}

// collect all the problems with one question
export function validateQuestion(question, { position = 0, isPublished = true } = {}) {
  const errors = []
  const label = describeQuestion(question, position)
  const report = (path, problem) => errors.push(`${label}: ${path} ${problem}`)

  if (!isPlainObject(question)) {
    errors.push(`${label}: must be an object`)
    return errors
  }

  reportUnknownFields(question, QUESTION_FIELDS, '', report)

  for (const requiredField of QUESTION_FIELDS) {
    if (!(requiredField in question)) {
      report(requiredField, 'is required')
    }
  }

  if ('domain' in question) checkDomain(question, report)
  if ('id' in question) checkId(question, report)

  if ('type' in question && !QUESTION_TYPES.includes(question.type)) {
    report('type', 'must be "single" or "multiple"')
  }

  if ('topic' in question) checkNonEmptyText(question.topic, 'topic', report)

  if ('question' in question && checkNonEmptyText(question.question, 'question', report)) {
    checkPositionDependentText(question.question, 'question', report)
    checkMultipleSelectionCue(question, report)
  }

  if ('source' in question && !ALLOWED_SOURCES.includes(question.source)) {
    report('source', `must be one of: ${ALLOWED_SOURCES.join(', ')}`)
  }

  if ('reference' in question) checkReference(question.reference, report)

  if ('verified' in question) {
    if (typeof question.verified !== 'boolean') {
      report('verified', 'must be true or false')
    } else if (isPublished && question.verified !== true) {
      report('verified', 'must be true for published questions (move unverified questions to question-drafts)')
    }
  }

  if ('options' in question) {
    const correctCount = checkOptions(question, report)
    if (correctCount !== null) {
      checkOptionCounts(question, correctCount, report)
    }
    if ('required_selections' in question) {
      checkRequiredSelections(question, correctCount, report)
    }
  } else if ('required_selections' in question) {
    checkRequiredSelections(question, null, report)
  }

  return errors
}

// check every file and catch IDs reused across the bank
export function validateQuestionBank(files) {
  const errors = []
  const fileThatFirstUsedId = new Map()

  for (const file of files) {
    const addError = (message) => errors.push(`${file.name}: ${message}`)

    if (!Array.isArray(file.questions)) {
      addError('the file must contain an array of questions')
      continue
    }

    file.questions.forEach((question, position) => {
      for (const message of validateQuestion(question, { position, isPublished: file.isPublished })) {
        addError(message)
      }

      if (!isPlainObject(question)) return
      const label = describeQuestion(question, position)

      if (Number.isInteger(question.domain) && question.domain !== file.expectedDomain) {
        addError(
          `${label}: domain is ${question.domain} but this file holds Domain ${file.expectedDomain} questions`,
        )
      }

      if (isValidIdFormat(question.id)) {
        if (fileThatFirstUsedId.has(question.id)) {
          addError(`${label}: id is already used in ${fileThatFirstUsedId.get(question.id)}`)
        } else {
          fileThatFirstUsedId.set(question.id, file.name)
        }
      }
    })
  }

  return errors
}
