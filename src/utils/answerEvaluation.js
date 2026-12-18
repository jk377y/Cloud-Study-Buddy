// ignore duplicate choices and options from other questions
function getValidSelectedIds(question, selectedOptionIds) {
  const validIds = new Set(question.options.map((option) => option.id))
  return [...new Set(selectedOptionIds)].filter((id) => validIds.has(id))
}

// check for the exact number of choices the question needs
export function hasRequiredSelections(question, selectedOptionIds) {
  return getValidSelectedIds(question, selectedOptionIds).length === question.required_selections
}

// replace a single choice or toggle one of several choices
export function getUpdatedSelection(question, currentIds, optionId) {
  if (question.type === 'single') return [optionId]
  if (currentIds.includes(optionId)) return currentIds.filter((id) => id !== optionId)
  return [...currentIds, optionId]
}

// check for an exact match in any order
export function evaluateAnswer(question, selectedOptionIds) {
  const selectedIds = getValidSelectedIds(question, selectedOptionIds)
  const selectedSet = new Set(selectedIds)
  const correctIds = question.options.filter((option) => option.is_correct).map((option) => option.id)

  const isCorrect =
    selectedSet.size === correctIds.length && correctIds.every((id) => selectedSet.has(id))

  return {
    isCorrect,
    selectedOptionIds: selectedIds,
    correctOptionIds: correctIds,
    requiredSelections: question.required_selections,
    optionResults: getOptionResults(question, selectedIds),
  }
}

// pair each option with its feedback and explanation
export function getOptionResults(question, selectedOptionIds) {
  const selectedSet = new Set(selectedOptionIds)
  return question.options.map((option) => {
    const isSelected = selectedSet.has(option.id)
    let outcome

    if (option.is_correct) outcome = isSelected ? 'selected-correct' : 'missed-correct'
    else outcome = isSelected ? 'selected-incorrect' : 'unselected-incorrect'

    return {
      optionId: option.id,
      isSelected,
      isCorrectOption: option.is_correct,
      outcome,
      explanation: option.explanation,
    }
  })
}
