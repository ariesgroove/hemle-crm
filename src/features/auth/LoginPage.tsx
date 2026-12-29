import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from './authStore'

const COMPTES = [
  { label: 'Administrateur', username: 'emilys', password: 'emilyspass' },
  { label: 'Commercial', username: 'michaelw', password: 'michaelwpass' },
]

export function LoginPage() {
  const login = useAuth((s) => s.login)
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!username.trim() || !password) return setError('Remplissez les deux champs.')
    setError('')
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate(location.state?.from ?? '/tableau-de-bord', { replace: true })
    } catch (e) {
      setError(
        (e as { status?: number }).status === 400
          ? 'Identifiant ou mot de passe incorrect.'
          : 'Connexion impossible. Vérifiez le réseau et réessayez.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login">
      <h1>HEMLÉ</h1>
      <p>La confiance au cœur de chaque vente.</p>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="username">Identifiant</label>
        <input id="username" autoComplete="username" value={username}
          onChange={(e) => setUsername(e.target.value)} />

        <label htmlFor="password">Mot de passe</label>
        <input id="password" type="password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} />

        {error && <p role="alert" className="error">{error}</p>}
        <button disabled={loading}>{loading ? 'Connexion…' : 'Se connecter'}</button>
      </form>

      <h2>Comptes de démonstration</h2>
      {COMPTES.map((c) => (
        <button key={c.username} type="button" className="secondary"
          onClick={() => { setUsername(c.username); setPassword(c.password) }}>
          {c.label} : {c.username} / {c.password}
        </button>
      ))}
    </main>
  )
}
