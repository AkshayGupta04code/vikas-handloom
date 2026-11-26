import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

export default function RequireAdmin() {
  const { session } = useAuth()
  const loc = useLocation()
  if (!session || session.role !== 'ADMIN') return <Navigate to="/admin/login" replace state={{ from: loc.pathname + loc.search }} />
  return <Outlet />
}
