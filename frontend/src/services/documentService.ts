import { api, isMockMode } from './api'
import { mockDocuments } from '../data/mock'
import type { DocFile } from '../types'
import type { AxiosProgressEvent } from 'axios'

export const documentService = {
  async list(): Promise<DocFile[]> {
    if (isMockMode) return mockDocuments
    const { data } = await api.get('/api/documents')
    return data
  },
  async upload(files: File[], onProgress?: (progress: number) => void): Promise<DocFile[]> {
    if (isMockMode) {
      return files.map((file, i) => ({
        id: `upload-${Date.now()}-${i}`,
        name: file.name,
        format: (file.name.split('.').pop()?.toUpperCase() || 'PDF') as 'PDF' | 'DOCX' | 'TXT',
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        uploadedAt: 'Just now',
        status: 'Indexed',
      }))
    }
    const form = new FormData()
    files.forEach(file => form.append('files', file))
    const { data } = await api.post('/api/documents/upload', form, {
      onUploadProgress: (event: AxiosProgressEvent) => {
        if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100))
      },
    })
    return data
  },
  async remove(id: string): Promise<void> {
    if (isMockMode) return
    await api.delete(`/api/documents/${id}`)
  },
  async clear(): Promise<void> {
    if (isMockMode) return
    await api.delete('/api/documents')
  },
}
