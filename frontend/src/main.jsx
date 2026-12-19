import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { AuthProvider } from './state/AuthProvider'
import { StudyProvider } from './state/StudyProvider'
import { ThemeProvider } from './state/ThemeProvider'
import { WorldProvider } from './state/WorldProvider'
import './styles/tokens.css'
import './styles/global.css'
import './styles/buildings.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <StudyProvider>
            <WorldProvider>
              <App />
            </WorldProvider>
          </StudyProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)