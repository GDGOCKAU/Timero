import { NavLink, Outlet } from 'react-router-dom'
import { GdgLogo } from '../components/GdgLogo'
import { useTheme } from '../state/ThemeProvider'
import { ExploreWorldsPicker } from './ExploreWorldsPicker'
import './study-space.css'

const tabs = [
  ['timer', 'Study Timer'],
  ['department-worlds', 'Department World'],
  ['personal-world', 'Personal World'],
  ['leaderboard', 'Study Leaderboard'],
  ['store', 'Store'],
]

export function AppShell() {
  const theme = useTheme()
  const themeLabel = `Switch to ${theme.isDark ? 'light' : 'dark'} mode`
  return (
    <div className="study-space">
      <header className="study-header">
        <div className="study-header-row">
          <div className="study-brand"><GdgLogo size={38} /><strong>Study Space</strong></div>
          <button type="button" className="study-theme-toggle" onClick={theme.toggle} aria-label={themeLabel} title={themeLabel}>
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              {theme.isDark
                ? <path d="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2" />
                : <path d="M20.5 15.2A8.8 8.8 0 0 1 8.8 3.5 9 9 0 1 0 20.5 15.2Z" />}
            </svg>
          </button>
        </div>
        <nav className="study-tabs" aria-label="Study Space">
          {tabs.map(([path, label]) => <NavLink key={path} to={`/study/${path}`}>{label}</NavLink>)}
          <ExploreWorldsPicker />
        </nav>
      </header>
      <Outlet />
    </div>
  )
}
