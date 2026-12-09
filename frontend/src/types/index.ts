export type DocumentStatus = 'Uploading' | 'Processing' | 'Indexed' | 'Failed'

export interface DocFile {
  id: string
  name: string
  format: 'PDF' | 'DOCX' | 'TXT' | 'PNG' | 'JPG' | 'JPEG' | 'WEBP'
  size: string
  uploadedAt: string
  createdAt?: string
  status: DocumentStatus
  pages?: number
  chunks?: number
}

export interface Conversation {
  id: string
  title: string
  documentName: string
  updatedAt: string
  createdAt?: string
  group: 'Today' | 'Yesterday' | 'Previous 7 Days' | 'Older'
}

export interface SourceReference {
  document: string
  page?: number | null
  snippet: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  sources?: SourceReference[]
}
