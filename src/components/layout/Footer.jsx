// show the contact link and independence notice
export default function Footer() {
  return (
    <footer className="site-footer">
      <p>
        An independent study tool. Not affiliated with or endorsed by <a href="https://aws.amazon.com/certification/" target="_blank" rel="noopener noreferrer">Amazon Web Services</a>.
      </p>
      <p>
        Found an issue?{'  '}
        <a href="mailto:jk377y.code@gmail.com?subject=Cloud%20Study%20Buddy%20-%20Issue%20Report">
          Report an Issue
        </a>{'  '}
        Include screenshot if possible.
      </p>
      <p>Visit the project on <a href="https://github.com/jk377y/Cloud-Study-Buddy" target="_blank" rel="noopener noreferrer">GitHub</a></p>
    </footer>
  )
}
