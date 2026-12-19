import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { TimerPage } from './pages/TimerPage'
import { copy, readTimerSetting, writeTimerSetting } from './pages/timerSettings'

const languageKey = 'timero:language'

export function App() {
  const [language, setLanguage] = useState(() => readTimerSetting(languageKey) === 'ar' ? 'ar' : 'en')
  const { pathname } = useLocation()
  const t = copy[language]
  const title = pathname === '/study/leaderboard' ? t.leaderboard : t.title
  const toggleLanguage = () => setLanguage(current => current === 'en' ? 'ar' : 'en')
  const preferences = { t, language, toggleLanguage }

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    document.title = title + ' · Timero'
    writeTimerSetting(languageKey, language)
  }, [language, title])

  return (
    <Routes>
      <Route path="study/timer" element={<TimerPage {...preferences} />} />
      <Route path="study/leaderboard" element={<LeaderboardPage {...preferences} />} />
      <Route path="*" element={<Navigate to="/study/timer" replace />} />
    </Routes>
  )
}
