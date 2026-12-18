import { useEffect, useState } from 'react'
import { getThemePreference, saveThemePreference } from '../services/storageService'

// check the device color preference
function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// apply the saved theme before the first paint
export function applyInitialTheme() {
  document.documentElement.dataset.theme = getThemePreference() ?? getSystemTheme()
}

// use the system theme until the student chooses one
export function useTheme() {
  const [savedTheme, setSavedTheme] = useState(getThemePreference)
  const [systemTheme, setSystemTheme] = useState(getSystemTheme)

  const theme = savedTheme ?? systemTheme

  // listen for changes to the device theme
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event) => setSystemTheme(event.matches ? 'dark' : 'light')

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // apply the current theme to the whole page
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // switch themes and remember the choice
  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setSavedTheme(nextTheme)
    saveThemePreference(nextTheme)
  }

  return { theme, toggleTheme }
}
