import { createHashRouter, Navigate } from 'react-router-dom'
import { startupPage } from './layout'
import CodingApp from '../apps/coding/CodingApp'

// Hash routes work when the packaged window loads from file://.
export const router = createHashRouter([
  { path: 'coding/tracker', element: <CodingApp /> },
  { path: 'coding/problem/*', element: <CodingApp /> },
  { path: 'coding/stats', element: <Navigate to="/coding/tracker" replace /> },
  { path: '*', element: <Navigate to={startupPage()} replace /> }
])
