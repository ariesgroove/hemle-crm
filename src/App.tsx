import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from 'react-router'
import { ProtectedRoute } from './app/ProtectedRoute'
import { LoginPage } from './features/auth/LoginPage'
import { ClientsPage } from './features/clients/ClientsPage'
import { ClientDetailPage } from './features/clients/ClientDetailPage'
import { ClientFormPage } from './features/clients/ClientFormPage'
import { CompaniesPage } from './features/companies/CompaniesPage'
import { CompanyDetailPage } from './features/companies/CompanyDetailPage'
import { PipelinePage } from './features/opportunities/PipelinePage'
import { OpportunityDetailPage } from './features/opportunities/OpportunityDetailPage'
import { OpportunityFormPage } from './features/opportunities/OpportunityFormPage'
import { ProductsPage } from './features/products/ProductsPage'
import { QuotesPage } from './features/quotes/QuotesPage'
import { QuoteDetailPage } from './features/quotes/QuoteDetailPage'
import { TasksPage } from './features/tasks/TasksPage'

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

function ClientEditRoute() {
  const { id } = useParams()
  const parsedId = Number(id)
  return Number.isInteger(parsedId) && parsedId > 0
    ? <ClientFormPage clientId={parsedId} />
    : <Message titre="404 : client introuvable" />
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
          <Route path="/clients/nouveau" element={<ClientFormPage />} />
          <Route path="/clients/:id/modifier" element={<ClientEditRoute />} />
          <Route path="/clients/:id" element={<ClientDetailPage />} />
          <Route path="/analyses" element={<TemporaryPage titre="Analyses" />} />
          <Route path="/entreprises" element={<CompaniesPage />} />
          <Route path="/entreprises/:id" element={<CompanyDetailPage />} />
          <Route path="/pipeline" element={<PipelinePage />} />
          <Route path="/pipeline/nouveau" element={<OpportunityFormPage />} />
          <Route path="/opportunites/:id/modifier" element={<OpportunityFormPage />} />
          <Route path="/opportunites/:id" element={<OpportunityDetailPage />} />
          <Route path="/devis" element={<QuotesPage />} />
          <Route path="/devis/:id" element={<QuoteDetailPage />} />
          <Route path="/produits" element={<ProductsPage />} />
          <Route path="/taches" element={<TasksPage />} />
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
