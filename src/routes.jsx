import { Navigate } from 'react-router-dom'
import App from './App.jsx'
import Home from './pages/Home.jsx'
import Study from './pages/Study.jsx'
import Test from './pages/Test.jsx'
import Progress from './pages/Progress.jsx'

// put each page inside the shared app layout
export const appRoutes = [
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: 'study', element: <Study /> },
      { path: 'test', element: <Test /> },
      { path: 'progress', element: <Progress /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]
