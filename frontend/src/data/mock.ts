import type { Conversation, DocFile } from '../types'

export const mockDocuments: DocFile[] = [
  { id: '1', name: 'Product Strategy 2025.pdf', format: 'PDF', size: '4.8 MB', uploadedAt: 'Today, 10:24 AM', status: 'Indexed', pages: 42, chunks: 186 },
  { id: '2', name: 'Research Notes.docx', format: 'DOCX', size: '2.1 MB', uploadedAt: 'Yesterday', status: 'Indexed', pages: 18, chunks: 94 },
  { id: '3', name: 'Market Analysis.txt', format: 'TXT', size: '860 KB', uploadedAt: 'Nov 26, 2025', status: 'Processing', chunks: 41 },
  { id: '4', name: 'API Documentation.pdf', format: 'PDF', size: '6.3 MB', uploadedAt: 'Nov 24, 2025', status: 'Indexed', pages: 67, chunks: 312 },
]

export const mockConversations: Conversation[] = [
  { id: 'c1', title: 'Q4 launch priorities', documentName: 'Product Strategy 2025.pdf', updatedAt: '10:42 AM', group: 'Today' },
  { id: 'c2', title: 'Summarize research findings', documentName: 'Research Notes.docx', updatedAt: 'Yesterday', group: 'Yesterday' },
  { id: 'c3', title: 'Market opportunity analysis', documentName: 'Market Analysis.txt', updatedAt: 'Nov 27', group: 'Previous 7 Days' },
  { id: 'c4', title: 'Authentication endpoints', documentName: 'API Documentation.pdf', updatedAt: 'Nov 18', group: 'Older' },
]
