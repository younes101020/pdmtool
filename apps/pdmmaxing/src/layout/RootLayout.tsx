import { Link, Outlet } from '@tanstack/react-router'
import { ThemeSelector } from '@pdm/theme/selector'

export function RootLayout() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <Link to="/" className="brand" aria-label="MassMeal, accueil">
          <span className="brand-mark" aria-hidden="true">
            m
          </span>
          <span>massmeal</span>
        </Link>
        <div className="header-note">
          <span className="status-dot" />
          <span>Vos données restent sur cet appareil</span>
          <ThemeSelector />
        </div>
      </header>
      <Outlet />
      <footer className="site-footer">
        <span>MassMeal · des estimations, pas un avis médical.</span>
        <span className="source-links">
          <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer">USDA</a>
          <span aria-hidden="true">·</span>
          <a href="https://ciqual.anses.fr/" target="_blank" rel="noreferrer">ANSES-Ciqual</a>
        </span>
      </footer>
    </div>
  )
}
