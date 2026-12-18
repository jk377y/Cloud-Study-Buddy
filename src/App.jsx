import { useRef } from 'react'
import { useStorageWarning } from './context/QuestionHistoryContext.jsx'
import { Outlet } from 'react-router-dom'
import Header from './components/layout/Header.jsx'
import Footer from './components/layout/Footer.jsx'
import StorageWarning from './components/layout/StorageWarning.jsx'
import { useTheme } from './hooks/useTheme.js'

// wrap each page with the shared header and footer
export default function App() {
  const { theme, toggleTheme } = useTheme()
  const warning = useStorageWarning()
  const mainRef = useRef(null)

  // keep the skip link from changing the hash route
  function handleSkipToMain(event) {
    event.preventDefault()
    mainRef.current.focus()
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main-content" onClick={handleSkipToMain}>
        Skip to main content
      </a>
      <Header theme={theme} onToggleTheme={toggleTheme} />
      <main id="main-content" className="main" tabIndex={-1} ref={mainRef}>
        <Outlet />
        {/* after the page content so it can pin to the bottom, away from the test timer */}
        {warning && <StorageWarning message={warning} />}
      </main>
      <Footer />
    </div>
  )
}
