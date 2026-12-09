import { api, isMockMode } from './api'
import type { ChatMessage, Conversation } from '../types'
import { mockConversations } from '../data/mock'

export const chatService = {
  async ask(
    question: string,
    documentId?: string,
    documentIds?: string[],
    mode: 'document' | 'general' = 'document',
  ): Promise<ChatMessage> {
    if (isMockMode) {
      await new Promise(resolve => setTimeout(resolve, 900))
      return {
        id: `answer-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        content: `### Document insight\n\nBased on the selected document, the key finding is that **execution should be focused on measurable outcomes**.\n\n- Prioritize initiatives with direct customer impact\n- Use quarterly checkpoints to validate progress\n- Assign clear ownership to each strategic workstream\n\nThe document also recommends maintaining a concise review cadence and separating validation experiments from committed roadmap items.`,
        sources: [
          { document: 'Product Strategy 2025.pdf', page: 12, snippet: 'Strategic initiatives should be organized around measurable customer outcomes and reviewed against quarterly targets.' },
          { document: 'Product Strategy 2025.pdf', page: 18, snippet: 'Clear ownership and a documented validation process reduce execution risk across cross-functional workstreams.' },
        ],
      }
    }
    const { data } = await api.post(
      '/api/chat/ask',
<<<<<<< HEAD
      { question, documentId, documentIds, mode },
=======
      { question, documentId, documentIds },
>>>>>>> origin/main
      { timeout: 130_000 },
    )
    return data
  },
  async history(): Promise<Conversation[]> {
    if (isMockMode) return mockConversations
    const { data } = await api.get('/api/chat/history')
    return data
  },
  async remove(id: string): Promise<void> {
    if (isMockMode) return
    await api.delete(`/api/chat/history/${id}`)
  },
  async clear(): Promise<void> {
    if (isMockMode) return
    await api.delete('/api/chat/history')
  },
}
