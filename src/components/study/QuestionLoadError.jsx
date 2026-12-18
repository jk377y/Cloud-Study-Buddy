// let the student retry a failed question download
export default function QuestionLoadError({ message, onRetry }) {
  return (
    <div className="notice notice--error" role="alert">
      <p className="notice__title">The questions could not be loaded.</p>
      <p>{message}</p>
      <button type="button" className="button" onClick={onRetry}>
        Try Again
      </button>
    </div>
  )
}
