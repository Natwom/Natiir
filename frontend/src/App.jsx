import { Routes, Route, Navigate } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Marketplace from './pages/Marketplace'
import PropertyDetails from './pages/PropertyDetails'
import MapDiscovery from './pages/MapDiscovery'
import Saved from './pages/Saved'
import Login from './pages/Login'
import Register from './pages/Register'
import About from './pages/About'
import Contact from './pages/Contact'
import Legal from './pages/Legal'
import BuyerDashboard from './dashboards/buyer/BuyerDashboard'
import TenantDashboard from './dashboards/tenant/TenantDashboard'
import LandlordDashboard from './dashboards/landlord/LandlordDashboard'
import MyProperties from './dashboards/landlord/MyProperties'
import AddProperty from './dashboards/landlord/AddProperty'
import ManageMedia from './dashboards/landlord/ManageMedia'
import ManageLocation from './dashboards/landlord/ManageLocation'
import Leases from './dashboards/landlord/Leases'
import LeaseDetail from './dashboards/landlord/LeaseDetail'
import AgentDashboard from './dashboards/agent/AgentDashboard'
import AgencyDashboard from './dashboards/agency/AgencyDashboard'
import ManagerDashboard from './dashboards/manager/ManagerDashboard'
import DeveloperDashboard from './dashboards/developer/DeveloperDashboard'
import InvestorDashboard from './dashboards/investor/InvestorDashboard'
import Terms from './pages/Terms'
import Privacy from './pages/Privacy'

const LISTERS = ['landlord', 'owner', 'agent', 'agency', 'developer']
const LEASERS = [...LISTERS, 'manager']

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/properties" element={<Marketplace />} />
        <Route path="/buy" element={<Marketplace listingType="sale" />} />
        <Route path="/rent" element={<Marketplace listingType="rent" />} />
        <Route path="/property/:id" element={<PropertyDetails />} />
        <Route path="/map" element={<MapDiscovery />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Legal />} />
        <Route path="/terms" element={<Legal />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
      </Route>

      <Route path="/dashboard/buyer" element={<ProtectedRoute roles={['buyer']}><BuyerDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/tenant" element={<ProtectedRoute roles={['tenant']}><TenantDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/landlord" element={<ProtectedRoute roles={['landlord', 'owner']}><LandlordDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/landlord/properties" element={<ProtectedRoute roles={LISTERS}><MyProperties /></ProtectedRoute>} />
      <Route path="/dashboard/landlord/properties/:id/media" element={<ProtectedRoute roles={LISTERS}><ManageMedia /></ProtectedRoute>} />
      <Route path="/dashboard/landlord/properties/:id/location" element={<ProtectedRoute roles={LISTERS}><ManageLocation /></ProtectedRoute>} />
      <Route path="/dashboard/landlord/add" element={<ProtectedRoute roles={LISTERS}><AddProperty /></ProtectedRoute>} />
      <Route path="/dashboard/landlord/leases" element={<ProtectedRoute roles={LEASERS}><Leases /></ProtectedRoute>} />
      <Route path="/dashboard/landlord/leases/:id" element={<ProtectedRoute roles={LEASERS}><LeaseDetail /></ProtectedRoute>} />
      <Route path="/dashboard/agent" element={<ProtectedRoute roles={['agent']}><AgentDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/agency" element={<ProtectedRoute roles={['agency']}><AgencyDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/manager" element={<ProtectedRoute roles={['manager']}><ManagerDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/developer" element={<ProtectedRoute roles={['developer']}><DeveloperDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/investor" element={<ProtectedRoute roles={['investor']}><InvestorDashboard /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}