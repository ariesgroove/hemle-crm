import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router'
import { ProtectedRoute } from './app/ProtectedRoute'
import { LoginPage } from './features/auth/LoginPage'
import { ClientsPage } from './features/clients/ClientsPage'

function Dashboard() {
  return (
    <main>
      <h1>Tableau de bord</h1>
      <Link to="/administration">Page réservée à l'administrateur</Link>
    </main>
  )
}

function Message({ titre }: { titre: string }) {
  return (
    <main>
      <h1>{titre}</h1>
      <Link to="/tableau-de-bord">Retour au tableau de bord</Link>
    </main>
  )
}

function TemporaryPage({ titre }: { titre: string }) {
  return (
    <main className="temporary-page">
      <p className="eyebrow">Écran provisoire</p>
      <h1>{titre}</h1>
      <p>Cette interface sera complétée dans la prochaine étape.</p>
      <Link to="/tableau-de-bord">Retour au tableau de bord</Link>
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/connexion" replace />} />
        <Route path="/connexion" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/tableau-de-bord" element={<Dashboard />} />
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/analyses" element={<TemporaryPage titre="Analyses" />} />
          <Route path="/entreprises" element={<TemporaryPage titre="Entreprises" />} />
          <Route path="/pipeline" element={<TemporaryPage titre="Pipeline" />} />
          <Route path="/devis" element={<TemporaryPage titre="Devis" />} />
          <Route path="/produits" element={<TemporaryPage titre="Produits" />} />
          <Route path="/taches" element={<TemporaryPage titre="Tâches" />} />
          <Route path="/parametres" element={<TemporaryPage titre="Paramètres" />} />
          <Route path="/403" element={<Message titre="403 : accès refusé" />} />
        </Route>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/administration" element={<Message titre="Administration" />} />
        </Route>
        <Route path="*" element={<Message titre="404 : page introuvable" />} />
      </Routes>
    </BrowserRouter>
  )
}
