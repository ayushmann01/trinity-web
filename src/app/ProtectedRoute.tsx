import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/shared/hooks/redux'

export function ProtectedRoute() {
  const location = useLocation()
  const isAuthed = useAppSelector((s) => Boolean(s.auth.accessToken))
  if (!isAuthed) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to={`/auth/login?from=${encodeURIComponent(from)}`} replace />
  }
  return <Outlet />
}
