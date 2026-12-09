import { createContext, useContext, useEffect, useState } from 'react'
import client from '../api/client'

const Ctx = createContext(null)

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('natiir_admin_token')
    if (!token) { setLoading(false); return }
    client.get('/auth/me')
      .then((r) => {
        if (r.data.roles?.includes('admin')) setAdmin(r.data)
        else localStorage.removeItem('natiir_admin_token')
      })
      .catch(() => localStorage.removeItem('natiir_admin_token'))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const r = await client.post('/auth/login', { email, password })
    const me = await client.get('/auth/me', {
      headers: { Authorization: `Bearer ${r.data.access_token}` },
    })
    if (!me.data.roles?.includes('admin')) throw new Error('Not an admin account')
    localStorage.setItem('natiir_admin_token', r.data.access_token)
    setAdmin(me.data)
  }

  const logout = () => {
    localStorage.removeItem('natiir_admin_token')
    setAdmin(null)
  }

  return <Ctx.Provider value={{ admin, loading, login, logout }}>{children}</Ctx.Provider>
}

export const useAdminAuth = () => useContext(Ctx)