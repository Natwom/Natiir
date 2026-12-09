import RoleHome from '../../components/RoleHome'

export default function AgencyDashboard() {
  return (
    <RoleHome
      title="Agency Dashboard"
      showListings
      actions={[
        { to: '/dashboard/landlord/add', title: 'Add a listing', desc: 'Publish a new property.' },
        { to: '/dashboard/landlord/properties', title: 'Agency listings', desc: 'Manage your listings.' },
        { to: '/properties', title: 'Marketplace', desc: 'Browse all published properties.' },
      ]}
    />
  )
}
