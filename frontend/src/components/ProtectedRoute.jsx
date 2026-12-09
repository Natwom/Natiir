import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function ProtectedRoute({ roles, children }) {
  const { user, loading, hasRole } = useAuth()
  if (loading) return <div className="p-10 text-center">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !hasRole(...roles)) return <Navigate to="/" replace />
  return children
}