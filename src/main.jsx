import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createHashRouter, RouterProvider } from 'react-router-dom'
import { appRoutes } from './routes.jsx'
import { QuestionHistoryProvider } from './context/QuestionHistoryContext.jsx'
import { applyInitialTheme } from './hooks/useTheme.js'
import { startAnalytics } from './services/analytics.js'
import './styles/themes.css'
import './styles/global.css'
import './styles/study.css'
import './styles/test.css'

applyInitialTheme()

// use hash links so each page works on a static host
const router = createHashRouter(appRoutes)

// start tracking here so React can't set it up twice
if (import.meta.env.PROD && import.meta.env.MODE === 'production') {
  startAnalytics(router)
}

// keep history available when the route changes
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QuestionHistoryProvider>
      <RouterProvider router={router} />
    </QuestionHistoryProvider>
  </StrictMode>,
)
