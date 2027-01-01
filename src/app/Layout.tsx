import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../features/auth/authStore'
import { getTasks } from '../features/tasks/taskRepository'
import { getClients } from '../features/clients/clientRepository'
import { getOpportunities } from '../features/opportunities/opportunityRepository'
import { getQuotes } from '../features/quotes/quoteRepository'
import { applyPreferences, loadPreferences } from '../features/settings/preferences'
import type { CrmClient } from '../features/clients/types'
import type { Opportunity } from '../features/opportunities/types'
import type { Quote } from '../features/quotes/types'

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
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Array<{ label: string; detail: string; to: string }>>([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notifications, setNotifications] = useState<Array<{ id: string; label: string; to: string }>>([])
  const [readNotifications, setReadNotifications] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('hemle-read-notifications') ?? '[]') as string[]
    } catch {
      return []
    }
  })

  const currentLabel = BREADCRUMB_LABELS[location.pathname] ?? 'Page'
  const unreadCount = notifications.filter((item) => !readNotifications.includes(item.id)).length

  useEffect(() => {
    applyPreferences(loadPreferences())
  }, [])

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setNotificationsOpen(false)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function loadNotifications() {
      try {
        const tasks = await getTasks()
        if (cancelled) return
        const today = new Date().toISOString().slice(0, 10)
        const overdue = tasks.filter((task) => !task.completed && task.dueDate < today)
        setNotifications(overdue.slice(0, 20).map((task) => ({
          id: `task-${task.id}`,
          label: `Tâche en retard : ${task.title}`,
          to: '/taches',
        })))
      } catch {
        if (!cancelled) setNotifications([])
      }
    }
    void loadNotifications()
    return () => {
      cancelled = true
    }
  }, [location.pathname])

  function handleLogout() {
    logout()
    navigate('/connexion', { replace: true })
  }

  async function runGlobalSearch(query: string) {
    setSearchQuery(query)
    const normalized = query.trim().toLocaleLowerCase()
    if (!normalized) {
      setSearchResults([])
      return
    }

    const routeResults = MEGA_MENU.flatMap((section) =>
      section.items.map((item) => ({
        label: item.label,
        detail: section.label,
        to: item.to,
      })),
    ).filter((item) =>
      `${item.label} ${item.detail}`.toLocaleLowerCase().includes(normalized),
    )

    try {
      const [clients, opportunities, quotes] = await Promise.all([
        getClients(),
        getOpportunities(),
        getQuotes(),
      ])
      const clientResults = clients
        .filter((client: CrmClient) =>
          `${client.firstName} ${client.lastName} ${client.company.name}`
            .toLocaleLowerCase()
            .includes(normalized),
        )
        .slice(0, 5)
        .map((client: CrmClient) => ({
          label: `${client.firstName} ${client.lastName}`,
          detail: `Client · ${client.company.name}`,
          to: `/clients/${client.id}`,
        }))
      const opportunityResults = opportunities
        .filter((opportunity: Opportunity) =>
          opportunity.title.toLocaleLowerCase().includes(normalized),
        )
        .slice(0, 5)
        .map((opportunity: Opportunity) => ({
          label: opportunity.title,
          detail: `Opportunité · ${opportunity.status}`,
          to: `/opportunites/${opportunity.id}`,
        }))
      const quoteResults = quotes
        .filter((quote: Quote) =>
          quote.reference.toLocaleLowerCase().includes(normalized),
        )
        .slice(0, 5)
        .map((quote: Quote) => ({
          label: quote.reference,
          detail: `Devis · ${quote.status}`,
          to: `/devis/${quote.id}`,
        }))
      setSearchResults([
        ...routeResults.slice(0, 5),
        ...clientResults,
        ...opportunityResults,
        ...quoteResults,
      ].slice(0, 12))
    } catch {
      setSearchResults(routeResults.slice(0, 12))
    }
  }

  function openSearchResult(to: string) {
    setSearchOpen(false)
    setSearchQuery('')
    setSearchResults([])
    navigate(to)
  }

  function markNotificationsRead() {
    const ids = notifications.map((item) => item.id)
    setReadNotifications(ids)
    localStorage.setItem('hemle-read-notifications', JSON.stringify(ids))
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

          <div className="global-actions">
            <button
              type="button"
              className="global-search-button"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen(true)}
            >
              <span>Rechercher</span>
              <kbd>Ctrl K</kbd>
            </button>

            <div className="notification-wrapper">
              <button
                type="button"
                className="notification-button"
                aria-label={`Notifications, ${unreadCount} non lues`}
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                Cloche
                {unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}
              </button>
              {notificationsOpen && (
                <section className="notification-panel" aria-label="Notifications">
                  <header>
                    <strong>Notifications</strong>
                    {notifications.length > 0 && (
                      <button type="button" onClick={markNotificationsRead}>Tout marquer comme lu</button>
                    )}
                  </header>
                  {notifications.length === 0 ? (
                    <p>Aucune notification.</p>
                  ) : (
                    <ul>
                      {notifications.map((item) => (
                        <li key={item.id}>
                          <Link
                            to={item.to}
                            onClick={() => {
                              setNotificationsOpen(false)
                              markNotificationsRead()
                            }}
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}
            </div>
          </div>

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

      {searchOpen && (
        <div
          className="global-search-backdrop"
          role="presentation"
          onMouseDown={() => setSearchOpen(false)}
        >
          <section
            className="global-search-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Recherche globale"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <label>
              <span>Rechercher dans HEMLÉ</span>
              <input
                autoFocus
                type="search"
                value={searchQuery}
                placeholder="Client, opportunité, devis, page…"
                onChange={(event) => void runGlobalSearch(event.target.value)}
              />
            </label>
            {searchQuery && searchResults.length === 0 ? (
              <p>Aucun résultat.</p>
            ) : (
              <ul>
                {searchResults.map((result) => (
                  <li key={`${result.to}-${result.label}`}>
                    <button type="button" onClick={() => openSearchResult(result.to)}>
                      <strong>{result.label}</strong>
                      <span>{result.detail}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <div id="main-content" className="app-content">
        <Outlet />
      </div>
    </div>
  )
}
