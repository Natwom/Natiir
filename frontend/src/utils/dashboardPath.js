const order = [
  ['landlord', '/dashboard/landlord'], ['owner', '/dashboard/landlord'],
  ['agency', '/dashboard/agency'], ['agent', '/dashboard/agent'],
  ['manager', '/dashboard/manager'], ['developer', '/dashboard/developer'],
  ['investor', '/dashboard/investor'], ['tenant', '/dashboard/tenant'],
  ['buyer', '/dashboard/buyer'],
]

const LABELS = {
  landlord: 'Landlord', owner: 'Landlord', agency: 'Agency', agent: 'Agent',
  manager: 'Property manager', developer: 'Developer', investor: 'Investor',
  tenant: 'Tenant', buyer: 'Buyer',
}

const roleNames = (user) => (user?.roles || []).map((r) => (typeof r === 'string' ? r : r?.name))

export function dashboardPath(user) {
  const names = roleNames(user)
  for (const [role, path] of order) if (names.includes(role)) return path
  return '/'
}

// Every dashboard this user can open, without duplicates
export function dashboardLinks(user) {
  const names = roleNames(user)
  const seen = new Set()
  const out = []
  for (const [role, path] of order) {
    if (names.includes(role) && !seen.has(path)) {
      seen.add(path)
      out.push({ path, label: LABELS[role] })
    }
  }
  return out
}