import { Link } from 'react-router-dom'

// show the starting points for study and practice tests
export default function Home() {
  return (
    <>
      <p className="lead">
        Free practice for the AWS Certified Cloud Practitioner (CLF-C02) exam.
        No account needed.
      </p>

      <div className="card-grid">
        <Link to="/study" className="card card--link">
          <h2>Study Mode</h2>
          <p>Untimed practice with an explanation for every answer.</p>
        </Link>
        <Link to="/test" className="card card--link">
          <h2>Test Mode</h2>
          <p>Timed practice tests with a score and domain breakdown.</p>
        </Link>
        <Link to="/progress" className="card card--link">
          <h2>Progress</h2>
          <p>See your study accuracy, missed question count, and recent test scores.</p>
        </Link>
      </div>
    </>
  )
}
