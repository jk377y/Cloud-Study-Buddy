import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import { createQuestionHistoryStore } from '../utils/questionHistoryStore.js'
import { openActivityStorage } from '../services/storageService.js'

const QuestionHistoryContext = createContext(null)

// share one history store across page changes
export function QuestionHistoryProvider({ children, store }) {
  const [ownStore] = useState(() => store ?? createQuestionHistoryStore(undefined, openActivityStorage()))

  return <QuestionHistoryContext.Provider value={ownStore}>{children}</QuestionHistoryContext.Provider>
}

// get the store from the nearest provider
export function useQuestionHistoryStore() {
  const store = useContext(QuestionHistoryContext)
  if (!store) throw new Error('useQuestionHistoryStore must be used inside QuestionHistoryProvider.')
  return store
}

// follow changes to one mode and check its history against the bank
export function useModeHistory(mode, bank) {
  const store = useQuestionHistoryStore()
  useEffect(() => {
    if (bank) store.reconcileBank(bank)
  }, [store, bank])
  const getSnapshot = () => store.getModeHistory(mode)

  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot)
}

// listen for problems saving activity
export function useStorageWarning() {
  const store = useQuestionHistoryStore()
  return useSyncExternalStore(store.subscribe, store.getStorageWarning, store.getStorageWarning)
}

// keep the dashboard in sync with saved attempts and tests
export function useProgress() {
  const store = useQuestionHistoryStore()
  return useSyncExternalStore(store.subscribe, store.getProgress, store.getProgress)
}
