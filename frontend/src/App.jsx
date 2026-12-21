import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { MiniTimer } from './components/MiniTimer'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { TimerPage } from './pages/TimerPage'
import { copy, focusHiddenKey, readTimerSetting, writeTimerSetting } from './pages/timerSettings'
import { useSessionAlerts } from './state/useSessionAlerts'

const languageKey = 'timero:language'
// The world drawing is large, so the Worlds page loads only when it is opened.
const WorldsPage = lazy(() => import('./pages/WorldsPage').then(module => ({ default: module.WorldsPage })))

export function App() {
  const [language, setLanguage] = useState(() => readTimerSetting(languageKey) === 'ar' ? 'ar' : 'en')
  // The focus screen can be minimized so the rest of Timero stays usable while a session runs.
  const [focusHidden, setFocusHiddenState] = useState(() => readTimerSetting(focusHiddenKey) === true)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const t = copy[language]
  const title = pathname === '/study/leaderboard' ? t.leaderboard : pathname === '/study/worlds' ? t.worlds : t.title
  const toggleLanguage = () => setLanguage(current => current === 'en' ? 'ar' : 'en')
  const setFocusHidden = value => {
    setFocusHiddenState(value)
    writeTimerSetting(focusHiddenKey, value || null)
  }
  const showFocus = () => {
    setFocusHidden(false)
    navigate('/study/timer')
  }
  const preferences = { t, language, toggleLanguage, focusHidden, setFocusHidden }
  useSessionAlerts()

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    document.title = title + ' · Timero'
    writeTimerSetting(languageKey, language)
  }, [language, title])

  return <>
    <Routes>
      <Route path="study/timer" element={<TimerPage {...preferences} />} />
      <Route path="study/leaderboard" element={<LeaderboardPage {...preferences} />} />
      {/* V2: the playable worlds (PersonalWorldPage, DepartmentWorldsPage, StorePage) are kept unrouted;
          this page shows the locked preview until they launch. */}
      <Route path="study/worlds" element={<Suspense fallback={null}><WorldsPage {...preferences} /></Suspense>} />
      <Route path="*" element={<Navigate to="/study/timer" replace />} />
    </Routes>
    {focusHidden && pathname !== '/study/timer' && <MiniTimer t={t} onOpen={showFocus} />}
  </>
}
