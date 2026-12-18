import { isHistory, isProgress } from './savedActivity.js'

// keep theme preferences separate from study data
const PREFERENCES_KEY = 'awsCcpBuddy:preferences:v1'

const VALID_THEMES = ['light', 'dark']

// fall back to empty preferences if storage cannot be read
function readPreferences() {
  try {
    const rawText = window.localStorage.getItem(PREFERENCES_KEY)
    if (!rawText) return {}

    const parsed = JSON.parse(rawText)
    const isPlainObject =
      parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    return isPlainObject ? parsed : {}
  } catch {
    return {}
  }
}

// let the caller know if the browser blocks saving
function writePreferences(preferences) {
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences))
    return true
  } catch {
    return false
  }
}

// ignore theme names the app no longer supports
export function getThemePreference() {
  const savedTheme = readPreferences().theme
  return VALID_THEMES.includes(savedTheme) ? savedTheme : null
}

// keep other preferences when saving the theme
export function saveThemePreference(theme) {
  if (!VALID_THEMES.includes(theme)) return false

  return writePreferences({ ...readPreferences(), theme })
}

// storage keys and warnings for saved activity
const HISTORY = 'awsCcpBuddy:history:v1'
const PROGRESS = 'awsCcpBuddy:progress:v1'
const unavailable = 'Progress is not being saved. Browser storage is unavailable or full.'
const unreadable = 'Saved activity is damaged or incompatible. New progress is not being saved.'
const changed = 'Saved activity changed in another tab. New progress is not being saved. Reload before starting another session.'

// open the saved question history and progress together
export function openActivityStorage() {
  let warning = null
  // keep the original values to spot changes from other tabs
  const previous = new Map()

  // check the version and contents before using a saved record
  function read(key, validate) {
    let raw
    try {
      raw = window.localStorage.getItem(key)
      previous.set(key, raw)
    } catch {
      warning = unavailable
      return
    }
    if (raw === null) return
    try {
      const record = JSON.parse(raw)
      if (record?.version === 1 && validate(record.data)) return record.data
    } catch {
      // leave unreadable data in storage
    }
    warning = unreadable
  }

  // remove the key when clearing a record
  function write(key, raw) {
    if (raw === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, raw)
  }

  // check for changes from another tab before writing
  function update(changes) {
    const written = []
    try {
      for (const [key, raw] of previous) {
        if (window.localStorage.getItem(key) !== raw) return changed
      }
      for (const [key, data] of changes) {
        const raw = data === null ? null : JSON.stringify({ version: 1, data })
        if (raw === previous.get(key)) continue
        write(key, raw)
        written.push([key, raw])
      }
      for (const [key, raw] of written) previous.set(key, raw)
      return null
    } catch {
      // undo a partial save only if the value is still ours
      for (const [key, raw] of written) {
        try {
          if (window.localStorage.getItem(key) === raw) write(key, previous.get(key))
        } catch {
          return 'Saved activity may be incomplete. New progress is not being saved.'
        }
      }
      return unavailable
    }
  }

  return {
    histories: read(HISTORY, isHistory),
    progress: read(PROGRESS, isProgress),
    getWarning: () => warning,
    // save only the records that changed
    save(histories, progress) {
      if (warning) return warning
      const changes = []
      if (histories) changes.push([HISTORY, histories])
      if (progress) changes.push([PROGRESS, progress])
      warning = update(changes)
      return warning
    },
    // clear activity without removing theme preferences
    clear() {
      if (previous.size !== 2) return unavailable
      warning = update([[HISTORY, null], [PROGRESS, null]])
      return warning
    },
  }
}
