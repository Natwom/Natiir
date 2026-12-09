import { lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout'
import Login from './pages/Login'

// Lazy-loaded so the charting library is only downloaded after login.
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Users = lazy(() => import('./pages/Users'))
const ListingApprovals = lazy(() => import('./pages/ListingApprovals'))
const Verifications = lazy(() => import('./pages/Verifications'))
const Payments = lazy(() => import('./pages/Payments'))
const Subscriptions = lazy(() => import('./pages/Subscriptions'))
const Messages = lazy(() => import('./pages/Messages'))
const SupportTickets = lazy(() => import('./pages/SupportTickets'))
const AuditLogs = lazy(() => import('./pages/AuditLogs'))

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="users" element={<Users />} />
        <Route path="listings" element={<ListingApprovals />} />
        <Route path="verifications" element={<Verifications />} />
        <Route path="payments" element={<Payments />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="messages" element={<Messages />} />
        <Route path="tickets" element={<SupportTickets />} />
        <Route path="audit" element={<AuditLogs />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}