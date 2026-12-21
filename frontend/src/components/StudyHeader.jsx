import {
  ChartBarIcon, ClockIcon, GlobeHemisphereWestIcon, MoonIcon, StarIcon, SunIcon, TranslateIcon,
} from '@phosphor-icons/react'
import { NavLink } from 'react-router-dom'
import { useTheme } from '../state/ThemeProvider'
import { GdgLogo } from './GdgLogo'

export function StudyHeader({ t, language, toggleLanguage }) {
  const { isDark, toggle } = useTheme()
  return <header className="timer-header">
    <div className="timer-header-inner">
      <div className="brand-lockup">
        <span className="brand-icon"><GdgLogo size={40} /></span>
        <span className="brand-name"><bdi>{t.organization}</bdi><small>{t.university}</small></span>
        <span className="brand-divider" aria-hidden="true" />
        <span className="product-name" lang="en">Timero</span>
      </div>
      <nav className="study-nav" aria-label={t.navigation}>
        <NavLink to="/study/timer"><ClockIcon aria-hidden="true" />{t.timer}</NavLink>
        <NavLink to="/study/leaderboard"><ChartBarIcon aria-hidden="true" />{t.leaderboard}</NavLink>
        <NavLink to="/study/worlds"><GlobeHemisphereWestIcon aria-hidden="true" />{t.worlds}</NavLink>
      </nav>
      <div className="header-actions">
        <button type="button" className="header-button language-button" onClick={toggleLanguage}
          lang={language === 'en' ? 'ar' : 'en'}><TranslateIcon aria-hidden="true" /><span>{t.language}</span></button>
        <button type="button" className="header-button theme-button" onClick={toggle} aria-label={isDark ? t.light : t.dark}>
          {isDark ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
        </button>
      </div>
    </div>
  </header>
}

export function BrandRule() {
  return <div className="brand-rule" aria-hidden="true"><i /><i /><i /><i /></div>
}

export function PointsSummary({ points, language, t }) {
  if (points == null) return null
  return <div className="points-summary" title={t.pointsRule}>
    <span className="points-icon" aria-hidden="true"><StarIcon weight="fill" /></span>
    <div><span>{t.yourPoints}</span><strong>{points.toLocaleString(language)}</strong></div>
  </div>
}
