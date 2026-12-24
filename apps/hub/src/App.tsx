import { useState } from 'react'
import { getMassMealUrl, getPhysiqUrl } from './appLinks'
import { AuthPanel } from './components/AuthPanel'
import { authClient } from './lib/auth'
import { ThemeSelector } from '@pdm/theme/selector'

export function App() {
  const massMealUrl = getMassMealUrl(import.meta.env.VITE_MASSMEAL_URL)
  const physiqUrl = getPhysiqUrl(import.meta.env.VITE_PHYSIQ_URL)
  const { data: session } = authClient.useSession()
  const [authOpen, setAuthOpen] = useState(false)

  async function signOut() {
    await authClient.signOut()
    window.location.reload()
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="PDMMaxing, accueil">
          <span className="brand-mark" aria-hidden="true">p</span>
          <span>pdm<span className="brand-light">maxing</span></span>
        </a>
        <div className="topbar-actions">
          <span className="topbar-note"><span className="status-dot" /> Outils indépendants, réunis au même endroit</span>
          <ThemeSelector />
          {session?.user ? (
            <button className="auth-button" type="button" onClick={() => void signOut()}>
              {session.user.name || session.user.email} · Déconnexion
            </button>
          ) : (
            <button className="auth-button" type="button" onClick={() => setAuthOpen(true)}>Se connecter</button>
          )}
        </div>
      </header>
      {authOpen && (
        <div className="auth-overlay" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAuthOpen(false)
        }}>
          <AuthPanel onClose={() => setAuthOpen(false)} />
        </div>
      )}

      <section className="hero" aria-labelledby="hero-title">
        <p className="eyebrow"><span /> VOTRE PROGRESSION, SANS DÉTOUR</p>
        <h1 id="hero-title">Tout ce qu’il faut.<br /><em>Rien de superflu.</em></h1>
        <p className="hero-copy">
          Des outils utiles pour accompagner votre entraînement, votre alimentation et votre progression.
        </p>
      </section>

      <section className="apps-section" aria-labelledby="apps-title">
        <div className="section-heading">
          <div>
            <p className="section-kicker">LE HUB</p>
            <h2 id="apps-title">Vos applications</h2>
          </div>
          <span className="app-count">02 disponibles</span>
        </div>

        <a className="app-card" href={massMealUrl} aria-label="Ouvrir MassMeal">
          <span className="card-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <path d="M24 7c-8.3 0-15 6.7-15 15 0 9.2 7.6 17 15 19 7.4-2 15-9.8 15-19 0-8.3-6.7-15-15-15Z" />
              <path d="M24 12v24M15 20c4 0 7 3 9 7 2-4 5-7 9-7" />
            </svg>
          </span>
          <span className="card-content">
            <span className="card-meta"><span className="card-status" /> NUTRITION</span>
            <span className="card-title">MassMeal</span>
            <span className="card-description">Composez un repas adapté à vos objectifs de prise de masse.</span>
          </span>
          <span className="card-action" aria-hidden="true">↗</span>
        </a>

        <a className="app-card" href={physiqUrl} aria-label="Ouvrir PHYSIQ">
          <span className="card-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <path d="M8 22v4M12 18v12M36 18v12M40 22v4M12 24h24M17 24v-9M31 24v-9" />
            </svg>
          </span>
          <span className="card-content">
            <span className="card-meta"><span className="card-status" /> ENTRAÎNEMENT</span>
            <span className="card-title">PHYSIQ</span>
            <span className="card-description">Générez des programmes de musculation adaptés à vos objectifs.</span>
          </span>
          <span className="card-action" aria-hidden="true">↗</span>
        </a>

        <p className="apps-footnote">MassMeal et PHYSIQ sont les applications disponibles dans le hub.</p>
      </section>

      <footer className="footer">
        <span>pdmmaxing <span className="footer-divider">/</span> des outils pour avancer</span>
        <span>Fait pour votre progression.</span>
      </footer>
    </main>
  )
}
