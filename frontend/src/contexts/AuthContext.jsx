import { createContext, useContext, useEffect, useState } from 'react'
import client from '../api/client'

const AuthContext = createContext(null)

// Backend may send roles as strings or as { id, name } objects
const roleName = (r) => (typeof r === 'string' ? r : r?.name)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('natiir_token')
    if (!token) { setLoading(false); return }
    client.get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem('natiir_token'))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const res = await client.post('/auth/login', { email, password })
    localStorage.setItem('natiir_token', res.data.access_token)
    const me = await client.get('/auth/me')
    setUser(me.data)
    return me.data
  }

  const register = async (data) => {
    const res = await client.post('/auth/register', data)
    localStorage.setItem('natiir_token', res.data.access_token)
    const me = await client.get('/auth/me')
    setUser(me.data)
    return me.data
  }

  const logout = () => {
    localStorage.removeItem('natiir_token')
    setUser(null)
  }

  const hasRole = (...roles) => {
    const names = (user?.roles || []).map(roleName)
    return names.some((n) => roles.includes(n) || n === 'admin')
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)