import axios from 'axios'

export const isMockMode = import.meta.env.VITE_MOCK_MODE !== 'false'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  timeout: 15000,
})

export function getApiErrorMessage(error: unknown, fallback = 'Unable to complete the request. Please try again.') {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') return 'The request timed out. Please retry.'
    if (!error.response) return 'The backend is unavailable. Check that DocuMind is running.'
    const data = error.response.data as { detail?: unknown } | undefined
    if (typeof data?.detail === 'string') return data.detail
    if (error.response.status === 403) return 'You do not have permission to perform this action.'
  }
  return error instanceof Error ? error.message : fallback
}

api.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('documind:session-expired'))
    }
    return Promise.reject(error)
  },
)
