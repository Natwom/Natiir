import axios from 'axios'

// Dev: '/api/v1' is proxied by Vite to the backend.
// Production: set VITE_API_URL, e.g. https://your-backend.example.com/api/v1
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
})

// Calls where a 401 should be handled by the caller, not by a page redirect
const NO_REDIRECT_PATHS = ['/auth/login', '/auth/register', '/auth/me']

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('natiir_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status
    const url = err.config?.url || ''
    const skip = NO_REDIRECT_PATHS.some((p) => url.includes(p))

    if (status === 401 && !skip) {
      localStorage.removeItem('natiir_token')
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(err)
  },
)

export default client