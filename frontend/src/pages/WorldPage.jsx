import { Navigate } from 'react-router-dom'

/** Legacy route → original isometric campus (Department Worlds). */
export function WorldPage() {
  return <Navigate to="/study/department-worlds" replace />
}