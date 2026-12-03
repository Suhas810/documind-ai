import axios from 'axios'

export const isMockMode = import.meta.env.VITE_MOCK_MODE !== 'false'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  timeout: 15000,
})
