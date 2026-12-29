import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth, type Role } from '../features/auth/authStore'
import { Layout } from './Layout'

export function ProtectedRoute({ role }: { role?: Role }) {
  const user = useAuth((s) => s.user)
  const checkSession = useAuth((s) => s.checkSession)
  const location = useLocation()

  useEffect(() => {
    if (useAuth.getState().tokens) void checkSession()
  }, [location.pathname, checkSession])

  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to="/403" replace />
  return <Layout />
}
