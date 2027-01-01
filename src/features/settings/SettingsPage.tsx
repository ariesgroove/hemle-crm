import { useEffect, useState } from 'react'
import { useAuth } from '../auth/authStore'
import { db } from '../../lib/db'
import {
  loadPreferences,
  resetPreferences,
  savePreferences,
  type DensityPreference,
  type ThemePreference,
} from './preferences'

export function SettingsPage() {
  const user = useAuth((state) => state.user)
  const logout = useAuth((state) => state.logout)
  const [theme, setTheme] = useState<ThemePreference>(() => loadPreferences().theme)
  const [density, setDensity] = useState<DensityPreference>(() => loadPreferences().density)
  const [message, setMessage] = useState('')
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    savePreferences({ theme, density })
  }, [density, theme])

  function updateTheme(nextTheme: ThemePreference) {
    setTheme(nextTheme)
  }

  function updateDensity(nextDensity: DensityPreference) {
    setDensity(nextDensity)
  }

  function resetDisplayPreferences() {
    if (!window.confirm('Réinitialiser uniquement les préférences d’affichage ?')) return
    const preferences = resetPreferences()
    setTheme(preferences.theme)
    setDensity(preferences.density)
    setMessage('Préférences réinitialisées.')
  }

  async function resetDemoData() {
    if (user?.role !== 'admin') return
    if (!window.confirm(
      'Réinitialiser toutes les données locales ? Les clients, entreprises dérivées, opportunités, devis, produits, tâches et préférences locales seront effacés.',
    )) return

    setResetting(true)
    setMessage('')
    try {
      await db.transaction(
        'rw',
        db.clients,
        db.opportunities,
        db.products,
        db.quotes,
        db.tasks,
        async () => {
          await db.clients.clear()
          await db.opportunities.clear()
          await db.products.clear()
          await db.quotes.clear()
          await db.tasks.clear()
        },
      )
      await db.syncState.clear()
      resetPreferences()
      setTheme('light')
      setDensity('comfortable')
      setMessage('Données locales réinitialisées. Les données DummyJSON seront chargées à nouveau.')
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'La réinitialisation a échoué.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <main className="settings-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Organisation</p>
          <h1>Paramètres</h1>
        </div>
      </header>

      {message && <p className="settings-message" role="status">{message}</p>}

      <section className="settings-card">
        <h2>Profil connecté</h2>
        <dl>
          <div><dt>Nom</dt><dd>{user?.firstName} {user?.lastName}</dd></div>
          <div><dt>Rôle</dt><dd>{user?.role === 'admin' ? 'Administrateur' : 'Commercial'}</dd></div>
        </dl>
        <button type="button" className="secondary" onClick={logout}>Se déconnecter</button>
      </section>

      <section className="settings-card">
        <h2>Affichage</h2>
        <fieldset>
          <legend>Thème</legend>
          <label>
            <input
              type="radio"
              name="theme"
              value="light"
              checked={theme === 'light'}
              onChange={() => updateTheme('light')}
            />
            Clair
          </label>
          <label>
            <input
              type="radio"
              name="theme"
              value="dark"
              checked={theme === 'dark'}
              onChange={() => updateTheme('dark')}
            />
            Sombre
          </label>
        </fieldset>
        <fieldset>
          <legend>Densité</legend>
          <label>
            <input
              type="radio"
              name="density"
              value="comfortable"
              checked={density === 'comfortable'}
              onChange={() => updateDensity('comfortable')}
            />
            Confortable
          </label>
          <label>
            <input
              type="radio"
              name="density"
              value="compact"
              checked={density === 'compact'}
              onChange={() => updateDensity('compact')}
            />
            Compacte
          </label>
        </fieldset>
        <button type="button" onClick={resetDisplayPreferences}>Réinitialiser les préférences</button>
      </section>

      {user?.role === 'admin' && (
        <section className="settings-card danger-card">
          <h2>Données de démonstration</h2>
          <p>Cette action est distincte de la réinitialisation des préférences.</p>
          <button type="button" className="danger-button" disabled={resetting} onClick={() => void resetDemoData()}>
            {resetting ? 'Réinitialisation…' : 'Réinitialiser les données locales'}
          </button>
        </section>
      )}
    </main>
  )
}
