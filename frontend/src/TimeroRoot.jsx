import { StrictMode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { AuthProvider } from './state/AuthProvider'
import { StudyProvider } from './state/StudyProvider'
import { ThemeProvider } from './state/ThemeProvider'
import './styles/timer.css'

export function TimeroRoot({ AccessProvider = AuthProvider }) {
  return <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AccessProvider>
          <StudyProvider>
            <App />
          </StudyProvider>
        </AccessProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
}
