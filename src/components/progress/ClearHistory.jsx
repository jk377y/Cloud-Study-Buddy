import { useState } from 'react'
import { useQuestionHistoryStore } from '../../context/QuestionHistoryContext.jsx'
import ConfirmDialog from '../common/ConfirmDialog.jsx'

// ask before clearing study and test history
export default function ClearHistory() {
  const store = useQuestionHistoryStore()
  const [state, setState] = useState('idle')

  return (
    <div className="progress-clear">
      <button className="button button--secondary" onClick={() => setState('confirm')}>
        Clear Study Buddy History
      </button>
      {state === 'cleared' && <p role="status">Study Buddy history cleared.</p>}
      {(state === 'confirm' || state === 'failed') && (
        <ConfirmDialog
          title="Clear Study Buddy History?"
          confirmLabel="Yes, Clear History"
          onCancel={() => setState('idle')}
          onConfirm={() => setState(store.clearHistory() ? 'cleared' : 'failed')}
        >
          <p>This permanently deletes your saved Study attempts, completed Test results and missed-question progress in this browser.</p>
          <p>It also resets which questions you’ve seen in Study and Test modes, including cycle and submission tracking.</p>
          <p>Your preferences will stay the same. You can’t undo this action.</p>
          {state === 'failed' && (
            <p role="alert" className="notice notice--warning">
              History could not be cleared. Check browser storage and try again, or cancel and reload to check for changes in another tab.
            </p>
          )}
        </ConfirmDialog>
      )}
    </div>
  )
}
