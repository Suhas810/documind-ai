import axios from 'axios'
import { api } from './api'

export type ServiceState = 'loading' | 'connected' | 'unavailable' | 'not-configured'

export interface SystemHealth {
  backend: ServiceState
  ollama: ServiceState
  model: ServiceState
  embeddings: ServiceState
  chromaDb: ServiceState
  checkedAt: Date | null
  detail: string | null
}

interface ApiHealth {
  status: string
}

interface OllamaHealth {
  status: 'connected' | 'unavailable' | 'model_missing'
  model_available: boolean
  model: string
  detail: string | null
}

export async function fetchSystemHealth(): Promise<SystemHealth> {
  const [backendResult, ollamaResult] = await Promise.allSettled([
    api.get<ApiHealth>('/api/health'),
    api.get<OllamaHealth>('/api/health/ollama', { timeout: 8000 }),
  ])

  const backend = backendResult.status === 'fulfilled' && backendResult.value.data.status === 'ok'
    ? 'connected'
    : 'unavailable'

  let ollama: ServiceState = 'unavailable'
  let model: ServiceState = 'unavailable'
  let detail: string | null = null

  if (ollamaResult.status === 'fulfilled') {
    ollama = ollamaResult.value.data.status === 'connected' ? 'connected' : 'unavailable'
    model = ollamaResult.value.data.model_available ? 'connected' : 'unavailable'
    detail = ollamaResult.value.data.detail
  } else if (axios.isAxiosError<OllamaHealth>(ollamaResult.reason) && ollamaResult.reason.response?.data) {
    const response = ollamaResult.reason.response.data
    ollama = response.status === 'model_missing' ? 'connected' : 'unavailable'
    model = response.model_available ? 'connected' : 'unavailable'
    detail = response.detail
  } else {
    detail = ollamaResult.reason instanceof Error ? ollamaResult.reason.message : 'Could not check Ollama status.'
  }

  return {
    backend,
    ollama,
    model,
    embeddings: 'not-configured',
    chromaDb: 'not-configured',
    checkedAt: new Date(),
    detail,
  }
}
