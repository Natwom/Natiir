import axios from 'axios'

// Dev: falls back to the local backend.
// Production: set VITE_API_URL on Render, e.g. https://natiir.onrender.com/api/v1
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1',
})

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('natiir_admin_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default client