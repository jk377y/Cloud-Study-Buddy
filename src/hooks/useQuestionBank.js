import { useCallback, useEffect, useState } from 'react'
import { loadQuestionBankState } from '../services/questionBankState.js'

// load questions and let the page retry after a failure
export function useQuestionBank() {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ status: 'loading', bank: [], error: null })

  // ignore late responses after leaving the page or retrying
  useEffect(() => {
    let ignoreResult = false

    loadQuestionBankState().then((result) => {
      if (!ignoreResult) setState(result)
    })

    return () => {
      ignoreResult = true
    }
  }, [attempt])

  // request another load
  const retry = useCallback(() => {
    setState({ status: 'loading', bank: [], error: null })
    setAttempt((previous) => previous + 1)
  }, [])

  return { ...state, retry }
}
