import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { ThemeProvider } from '@pdm/theme/react'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider themeColors={{ light: '#f4f7f1', dark: '#111a16' }}>
      <App />
    </ThemeProvider>
  </StrictMode>,
)
