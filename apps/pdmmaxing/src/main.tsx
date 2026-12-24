import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { ThemeProvider } from '@pdm/theme/react'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider themeColors={{ light: '#f6f7f3', dark: '#172b27' }}>
      <App />
    </ThemeProvider>
  </StrictMode>,
)
