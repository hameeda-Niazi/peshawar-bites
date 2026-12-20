import axios from 'axios'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
const configuredApiBaseUrl = configuredApiUrl?.replace(/\/+$/, '')
const apiBaseUrl = import.meta.env.DEV
  ? '/api'
  : configuredApiBaseUrl
    ? (/\/api$/i.test(configuredApiBaseUrl) ? configuredApiBaseUrl : `${configuredApiBaseUrl}/api`)
    : undefined

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (!config.baseURL) {
    return Promise.reject(new Error('The production API URL is not configured. Set VITE_API_URL to your deployed backend API URL.'))
  }
  const isAuthSubmission = ['/auth/login', '/auth/register'].some((path) => config.url?.endsWith(path))
  if (isAuthSubmission) {
    delete config.headers.Authorization
    return config
  }
  const token = localStorage.getItem('pb_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(undefined, (error) => {
  const isAuthSubmission = ['/auth/login', '/auth/register'].some((path) => error.config?.url?.endsWith(path))
  const requestToken = error.config?.headers?.Authorization?.replace(/^Bearer\s+/, '')
  const currentToken = localStorage.getItem('pb_token')
  if (error.response?.status === 401 && !isAuthSubmission && requestToken === currentToken) {
    window.dispatchEvent(new Event('pb:auth-expired'))
  }
  return Promise.reject(error)
})

export function getErrorMessage(error) {
  if (!error.response && (error.code === 'ERR_NETWORK' || error.message === 'Network Error')) {
    return 'Could not reach the restaurant API. Check that the backend is running, VITE_API_URL is correct, and the backend allows this website in CLIENT_URL.'
  }
  return error.response?.data?.message || error.message || 'Something went wrong. Please try again.'
}

export default api
