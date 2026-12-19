import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './layout/AppShell'
import { DepartmentWorldsPage } from './pages/DepartmentWorldsPage'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { PersonalWorldPage } from './pages/PersonalWorldPage'
import { StorePage } from './pages/StorePage'
import { TimerPage } from './pages/TimerPage'
import { WorldPage } from './pages/WorldPage'

const BuildingPreview = import.meta.env.DEV ? lazy(() => import('./pages/BuildingPreviewPage')) : null

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/study/timer" replace />} />
        <Route path="study" element={<Navigate to="/study/timer" replace />} />
        <Route path="study/timer" element={<TimerPage />} />
        <Route path="study/world" element={<WorldPage />} />
        <Route path="study/personal-world" element={<PersonalWorldPage />} />
        <Route path="study/personal-world/:memberId" element={<PersonalWorldPage />} />
        <Route path="study/department-worlds" element={<DepartmentWorldsPage />} />
        <Route path="study/leaderboard" element={<LeaderboardPage />} />
        <Route path="study/store" element={<StorePage />} />
        {BuildingPreview && <Route path="study/building-preview"
          element={<Suspense fallback={null}><BuildingPreview /></Suspense>} />}
        <Route path="*" element={<Navigate to="/study/timer" replace />} />
      </Route>
    </Routes>
  )
}
