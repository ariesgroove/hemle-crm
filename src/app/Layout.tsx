import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../features/auth/authStore'

const MEGA_MENU = [
  {
    label: 'Pilotage',
    items: [
      { label: 'Tableau de bord', to: '/tableau-de-bord' },
      { label: 'Analyses', to: '/analyses' },
    ],
  },
  {
    label: 'Clients',
    items: [
      { label: 'Clients', to: '/clients' },
      { label: 'Entreprises', to: '/entreprises' },
    ],
  },
  {
    label: 'Commerce',
    items: [
      { label: 'Pipeline', to: '/pipeline' },
      { label: 'Devis', to: '/devis' },
      { label: 'Produits', to: '/produits' },
    ],
  },
  {
    label: 'Organisation',
    items: [
      { label: 'Tâches', to: '/taches' },
      { label: 'Paramètres', to: '/parametres' },
    ],
  },
] as const

const BREADCRUMB_LABELS: Record<string, string> = {
  '/tableau-de-bord': 'Tableau de bord',
  '/analyses': 'Analyses',
  '/clients': 'Clients',
  '/entreprises': 'Entreprises',
  '/pipeline': 'Pipeline',
  '/devis': 'Devis',
  '/produits': 'Produits',
  '/taches': 'Tâches',
  '/parametres': 'Paramètres',
  '/403': 'Accès refusé',
  '/administration': 'Administration',
}

export function Layout() {
  const user = useAuth((state) => state.user)
  const logout = useAuth((state) => state.logout)
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const currentLabel = BREADCRUMB_LABELS[location.pathname] ?? 'Page'

  function handleLogout() {
    logout()
    navigate('/connexion', { replace: true })
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Aller au contenu</a>

      <header className="topbar">
        <div className="topbar-main">
          <Link className="brand" to="/tableau-de-bord" aria-label="HEMLÉ, tableau de bord">
            HEMLÉ
          </Link>

          <button
            type="button"
            className="mobile-menu-button"
            aria-expanded={mobileOpen}
            aria-controls="primary-navigation"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? 'Fermer' : 'Menu'}
          </button>

          <nav
            id="primary-navigation"
            className={`primary-navigation ${mobileOpen ? 'is-open' : ''}`}
            aria-label="Navigation principale"
          >
            {MEGA_MENU.map((section) => (
              <details className="mega-menu" key={section.label}>
                <summary
                  className={
                    section.items.some((item) => item.to && location.pathname.startsWith(item.to))
                      ? 'active'
                      : ''
                  }
                >
                  {section.label}
                </summary>
                <div className="mega-menu-panel">
                  {section.items.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      aria-current={location.pathname === item.to ? 'page' : undefined}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </details>
            ))}
          </nav>

          <div className="profile-actions">
            <div className="profile" aria-label="Profil connecté">
              {user?.image ? <img src={user.image} alt="" /> : <span aria-hidden="true">HM</span>}
              <div>
                <strong>{user?.firstName} {user?.lastName}</strong>
                <small>{user?.role === 'admin' ? 'Administrateur' : 'Commercial'}</small>
              </div>
            </div>
            <button type="button" className="logout-button" onClick={handleLogout}>
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <nav className="breadcrumb" aria-label="Fil d'Ariane">
        <ol>
          <li><Link to="/tableau-de-bord">HEMLÉ</Link></li>
          <li aria-current="page">{currentLabel}</li>
        </ol>
      </nav>

      <div id="main-content" className="app-content">
        <Outlet />
      </div>
    </div>
  )
}
