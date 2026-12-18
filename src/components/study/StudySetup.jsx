import { useState } from 'react'
import { getAvailableCount } from '../../utils/questionSelection.js'
import { ALL_DOMAINS } from '../../utils/questionHistory.js'
import {
  DOMAIN_CHOICES,
  LENGTH_CHOICES,
  formatQuestionCount,
  getScopeLabel,
  getSetupInfo,
  prepareStudySession,
} from '../../utils/studySetup.js'

// choose the study domain and round length
export default function StudySetup({
  bank,
  history,
  onStart,
  initialScope = ALL_DOMAINS,
  initialRequestedCount = LENGTH_CHOICES[0].value,
}) {
  const [scope, setScope] = useState(initialScope)
  const [requestedCount, setRequestedCount] = useState(initialRequestedCount)

  const info = getSetupInfo({ bank, history, scope, requestedCount })

  // start a round only when questions are available
  function handleSubmit(event) {
    event.preventDefault()
    if (!info.canStart) return
    onStart(prepareStudySession({ bank, history, scope, requestedCount }))
  }

  return (
    <form className="study-setup" onSubmit={handleSubmit}>
      <fieldset className="choice-group">
        <legend>Domain</legend>
        <div className="choice-list">
          {DOMAIN_CHOICES.map((domainChoice) => (
            <label className="choice" key={domainChoice}>
              <input
                type="radio"
                name="study-domain"
                value={String(domainChoice)}
                checked={domainChoice === scope}
                onChange={() => setScope(domainChoice)}
              />
              <span className="choice__text">
                <span className="choice__label">{getScopeLabel(domainChoice)}</span>
                <span className="choice__detail">
                  {formatQuestionCount(getAvailableCount(bank, domainChoice))}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="choice-group">
        <legend>Session length</legend>
        <div className="choice-list choice-list--compact">
          {LENGTH_CHOICES.map((lengthChoice) => (
            <label className="choice" key={String(lengthChoice.value)}>
              <input
                type="radio"
                name="study-length"
                value={String(lengthChoice.value)}
                checked={lengthChoice.value === requestedCount}
                onChange={() => setRequestedCount(lengthChoice.value)}
              />
              <span className="choice__text">
                <span className="choice__label">{lengthChoice.label}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="setup-summary" role="status">
        <p className="setup-summary__available">{info.availableText}</p>
        {info.lengthText && <p className="setup-summary__length">{info.lengthText}</p>}
        {info.emptyMessage && <p className="notice notice--warning">{info.emptyMessage}</p>}
        {info.shortfallMessage && <p className="notice notice--warning">{info.shortfallMessage}</p>}
        {info.balanceMessage && <p className="notice notice--info">{info.balanceMessage}</p>}
      </div>

      <button type="submit" className="button" disabled={!info.canStart}>
        Start Study Session
      </button>
    </form>
  )
}
