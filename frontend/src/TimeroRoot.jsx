import { StrictMode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { AuthProvider } from './state/AuthProvider'
import { StudyProvider } from './state/StudyProvider'
import { ThemeProvider } from './state/ThemeProvider'
import { WorldProvider } from './state/WorldProvider'
import './styles/tokens.css'
import './styles/global.css'
import './styles/buildings.css'

export function TimeroRoot({ AccessProvider = AuthProvider }) {
  return <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AccessProvider>
          <StudyProvider>
            <WorldProvider>
              <App />
            </WorldProvider>
          </StudyProvider>
        </AccessProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
}
