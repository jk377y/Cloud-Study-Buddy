import { NavLink } from 'react-router-dom'
import mascotImage from '../../assets/mascot/mascot-header.png'

// keep the main navigation and theme switch together
export default function Header({ theme, onToggleTheme }) {
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <NavLink to="/" className="site-header__brand">
          <img
            src={mascotImage}
            alt=""
            className="site-header__logo"
            width="48"
            height="48"
          />
          <span className="site-header__brand-accent">Cloud Study Buddy</span>
        </NavLink>

        <nav className="site-nav" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/study">Study</NavLink>
          <NavLink to="/test">Test</NavLink>
          <NavLink to="/progress">Progress</NavLink>
        </nav>

        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={`Switch to ${nextTheme} theme`}
        >
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>
    </header>
  )
}
