import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateQuestionBank } from '../src/utils/questionValidation.js'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// allow the validator to run against temporary test folders
const publishedFolder = path.resolve(process.argv[2] ?? path.join(repoRoot, 'public', 'questions'))
const draftsFolder = path.resolve(process.argv[3] ?? path.join(repoRoot, 'question-drafts'))

const PUBLISHED_FILE_PATTERN = /^domain-([1-4])\.json$/

// allow temporary question files only in drafts
const DRAFT_FILE_PATTERN = /^domain-([1-4])(?:-temp)?\.json$/

const problems = []

// read the domain files and collect errors without stopping at the first one
function loadQuestionFiles(folderPath, displayName, isPublished) {
  const files = []

  if (!existsSync(folderPath)) {
    if (isPublished) problems.push(`${displayName}: folder not found`)
    return files
  }

  const filePattern = isPublished ? PUBLISHED_FILE_PATTERN : DRAFT_FILE_PATTERN
  const nameHint = isPublished ? 'use domain-1.json to domain-4.json' : 'use domain-N.json or domain-N-temp.json, where N is 1 to 4'
  const jsonFileNames = readdirSync(folderPath).filter((fileName) => fileName.endsWith('.json'))

  for (const fileName of jsonFileNames) {
    const match = filePattern.exec(fileName)
    if (!match) {
      problems.push(`${displayName}/${fileName}: unexpected file name (${nameHint})`)
      continue
    }

    const name = `${displayName}/${fileName}`
    try {
      const questions = JSON.parse(readFileSync(path.join(folderPath, fileName), 'utf-8'))
      files.push({ name, expectedDomain: Number(match[1]), isPublished, questions })
    } catch (error) {
      problems.push(`${name}: not valid JSON (${error.message})`)
    }
  }

  // require all four published domains
  if (isPublished) {
    for (let domain = 1; domain <= 4; domain++) {
      if (!jsonFileNames.includes(`domain-${domain}.json`)) {
        problems.push(`${displayName}/domain-${domain}.json: file is missing`)
      }
    }
  }

  return files
}

// check published and draft questions together for duplicate IDs
const publishedFiles = loadQuestionFiles(publishedFolder, 'public/questions', true)
const draftFiles = loadQuestionFiles(draftsFolder, 'question-drafts', false)

problems.push(...validateQuestionBank([...publishedFiles, ...draftFiles]))

// count questions in files that contain lists
function countQuestions(files) {
  return files.reduce((total, file) => total + (Array.isArray(file.questions) ? file.questions.length : 0), 0)
}

// fail the build if any question checks failed
if (problems.length > 0) {
  console.error(`Question validation failed with ${problems.length} problem(s):\n`)
  for (const problem of problems) {
    console.error(`  - ${problem}`)
  }
  process.exitCode = 1
} else {
  console.log(
    `Question validation passed: ${countQuestions(publishedFiles)} published, ${countQuestions(draftFiles)} draft.`,
  )
}
