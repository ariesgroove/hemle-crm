import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <main className="status-page">
      <p className="status-code">404</p>
      <h1>Page introuvable</h1>
      <p>Cette adresse ou cet identifiant ne correspond à aucune interface HEMLÉ.</p>
      <div className="status-actions">
        <Link className="primary-link" to="/tableau-de-bord">Tableau de bord</Link>
        <Link className="secondary-link" to="/">Accueil public</Link>
      </div>
    </main>
  )
}

export function ForbiddenPage() {
  return (
    <main className="status-page">
      <p className="status-code">403</p>
      <h1>Accès refusé</h1>
      <p>Cette action est réservée à un utilisateur disposant du rôle administrateur.</p>
      <div className="status-actions">
        <Link className="primary-link" to="/tableau-de-bord">Retour au tableau de bord</Link>
        <Link className="secondary-link" to="/connexion">Changer de compte</Link>
      </div>
    </main>
  )
}
