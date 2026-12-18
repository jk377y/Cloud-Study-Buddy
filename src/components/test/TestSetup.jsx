import { useState } from 'react'
import { ALL_DOMAINS } from '../../utils/questionHistory.js'
import { getAvailableCount } from '../../utils/questionSelection.js'
import { DOMAIN_CHOICES, formatQuestionCount, getScopeLabel } from '../../utils/studySetup.js'
import { DEFAULT_FORMAT_ID, getFormatSummary, getTestSetupInfo, prepareTest } from '../../utils/testSetup.js'

// choose a test format and domain
export default function TestSetup({ bank, history, onStart, initialScope = ALL_DOMAINS, initialFormatId = DEFAULT_FORMAT_ID }) {
  const [scope, setScope] = useState(initialScope)
  const [formatId, setFormatId] = useState(initialFormatId)

  const info = getTestSetupInfo({ bank, history, scope, formatId })

  // check availability before starting the test
  function handleSubmit(event) {
    event.preventDefault()
    if (!info.canStart) return
    onStart(prepareTest({ bank, history, scope, formatId }))
  }

  return (
    <form className="test-setup" onSubmit={handleSubmit}>
      <fieldset className="choice-group">
        <legend>Domain</legend>
        <div className="choice-list">
          {DOMAIN_CHOICES.map((domainChoice) => (
            <label className="choice" key={domainChoice}>
              <input
                type="radio"
                name="test-domain"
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
        <legend>Format</legend>
        <div className="format-list">
          {info.formats.map(({ format, canStart, availableCount }) => (
            <label
              className={`choice format-choice${format.isExamLength ? ' format-choice--exam' : ''}`}
              key={format.id}
            >
              <input
                type="radio"
                name="test-format"
                value={format.id}
                checked={format.id === formatId}
                onChange={() => setFormatId(format.id)}
              />
              <span className="format-choice__text">
                <span className="format-choice__heading">
                  <span className="choice__label">{format.name}</span>
                  {format.label && <span className="format-choice__badge">{format.label}</span>}
                </span>
                <span className="choice__detail">{getFormatSummary(format)}</span>
                {format.description && <span className="format-choice__description">{format.description}</span>}
                {format.disclaimer && <span className="format-choice__disclaimer">{format.disclaimer}</span>}
                {!canStart && (
                  <span className="format-choice__unavailable">
                    Not enough questions: {availableCount} of {format.questionCount} available
                  </span>
                )}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="setup-summary" role="status">
        <p className="setup-summary__available">{info.availableText}</p>
        {info.lengthText && <p className="setup-summary__length">{info.lengthText}</p>}
        {info.shortageMessage && <p className="notice notice--warning">{info.shortageMessage}</p>}
        {info.reuseMessage && <p className="notice notice--info">{info.reuseMessage}</p>}
      </div>

      <button type="submit" className="button" disabled={!info.canStart}>
        Start Test
      </button>
    </form>
  )
}
