import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, useParams } from 'react-router'
import { ProtectedRoute } from './app/ProtectedRoute'
import { RouteFallback } from './app/RouteFallback'
import { ForbiddenPage, NotFoundPage } from './app/StatusPages'

const LoginPage = lazy(() => import('./features/auth/LoginPage').then((module) => ({ default: module.LoginPage })))
const LandingPage = lazy(() => import('./features/landing/LandingPage').then((module) => ({ default: module.LandingPage })))
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage').then((module) => ({ default: module.DashboardPage })))
const ClientsPage = lazy(() => import('./features/clients/ClientsPage').then((module) => ({ default: module.ClientsPage })))
const ClientDetailPage = lazy(() => import('./features/clients/ClientDetailPage').then((module) => ({ default: module.ClientDetailPage })))
const ClientFormPage = lazy(() => import('./features/clients/ClientFormPage').then((module) => ({ default: module.ClientFormPage })))
const CompaniesPage = lazy(() => import('./features/companies/CompaniesPage').then((module) => ({ default: module.CompaniesPage })))
const CompanyDetailPage = lazy(() => import('./features/companies/CompanyDetailPage').then((module) => ({ default: module.CompanyDetailPage })))
const PipelinePage = lazy(() => import('./features/opportunities/PipelinePage').then((module) => ({ default: module.PipelinePage })))
const OpportunityDetailPage = lazy(() => import('./features/opportunities/OpportunityDetailPage').then((module) => ({ default: module.OpportunityDetailPage })))
const OpportunityFormPage = lazy(() => import('./features/opportunities/OpportunityFormPage').then((module) => ({ default: module.OpportunityFormPage })))
const ProductsPage = lazy(() => import('./features/products/ProductsPage').then((module) => ({ default: module.ProductsPage })))
const QuotesPage = lazy(() => import('./features/quotes/QuotesPage').then((module) => ({ default: module.QuotesPage })))
const QuoteDetailPage = lazy(() => import('./features/quotes/QuoteDetailPage').then((module) => ({ default: module.QuoteDetailPage })))
const TasksPage = lazy(() => import('./features/tasks/TasksPage').then((module) => ({ default: module.TasksPage })))
const AnalysesPage = lazy(() => import('./features/reports/AnalysesPage').then((module) => ({ default: module.AnalysesPage })))
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then((module) => ({ default: module.SettingsPage })))

function ClientEditRoute() {
  const { id } = useParams()
  const parsedId = Number(id)
  return Number.isInteger(parsedId) && parsedId > 0
    ? <ClientFormPage clientId={parsedId} />
    : <NotFoundPage />
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/connexion" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/tableau-de-bord" element={<DashboardPage />} />
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/clients/nouveau" element={<ClientFormPage />} />
          <Route path="/clients/:id/modifier" element={<ClientEditRoute />} />
          <Route path="/clients/:id" element={<ClientDetailPage />} />
          <Route path="/analyses" element={<AnalysesPage />} />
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
          <Route path="/parametres" element={<SettingsPage />} />
          <Route path="/403" element={<ForbiddenPage />} />
        </Route>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/administration" element={<DashboardPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
