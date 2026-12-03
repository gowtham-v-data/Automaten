import { create } from 'zustand'

import { API_BASE } from '@/lib/api'

export interface KnowledgeBase {
  id: string
  name: string
  description: string
  access_scope: string
  document_count: number
  created_at: number
}

export interface KBDocument {
  id: string
  kb_id: string
  title: string
  source_type: string
  source_uri: string
  version: number
  chunk_count: number
  updated_at: number
}

export interface RAGCitation {
  index: number
  document_id: string
  title: string
  source_uri: string
  snippet: string
  score: number
}

export interface RAGQueryResult {
  answer: string
  abstained: boolean
  top_score: number
  rewritten_query: string
  citations: RAGCitation[]
}

export interface RetrievalLog {
  id: string
  kb_id: string
  query: string
  rewritten_query: string
  top_score: number
  abstained: boolean
  citations: RAGCitation[]
  created_at: number
}

interface RAGState {
  knowledgeBases: KnowledgeBase[]
  selectedKbId: string
  documents: KBDocument[]
  logs: RetrievalLog[]
  lastResult: RAGQueryResult | null
  loading: boolean
  ingesting: boolean
  error: string | null

  loadKnowledgeBases: () => Promise<void>
  selectKb: (kbId: string) => Promise<void>
  createKnowledgeBase: (name: string, description: string) => Promise<void>
  loadDocuments: (kbId: string) => Promise<void>
  loadLogs: (kbId: string) => Promise<void>
  uploadFile: (file: File) => Promise<string | null>
  indexCurrentPage: () => Promise<string | null>
  deleteDocument: (docId: string) => Promise<void>
  queryKb: (query: string) => Promise<void>
}

export const useRAGStore = create<RAGState>((set, get) => ({
  knowledgeBases: [],
  selectedKbId: 'default-kb',
  documents: [],
  logs: [],
  lastResult: null,
  loading: false,
  ingesting: false,
  error: null,

  loadKnowledgeBases: async () => {
    try {
      const res = await fetch(`${API_BASE}/knowledge-bases`)
      if (!res.ok) return
      const data = await res.json()
      const kbs: KnowledgeBase[] = data.knowledge_bases || []
      set({ knowledgeBases: kbs })
      const current = get().selectedKbId
      const target = kbs.find((k) => k.id === current)?.id || kbs[0]?.id
      if (target) {
        set({ selectedKbId: target })
        await Promise.all([get().loadDocuments(target), get().loadLogs(target)])
      }
    } catch {
      // ignore
    }
  },

  selectKb: async (kbId) => {
    set({ selectedKbId: kbId, lastResult: null, error: null })
    await Promise.all([get().loadDocuments(kbId), get().loadLogs(kbId)])
  },

  createKnowledgeBase: async (name, description) => {
    if (!name.trim()) return
    try {
      const res = await fetch(`${API_BASE}/knowledge-bases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description: description.trim() })
      })
      if (!res.ok) throw new Error('Failed to create knowledge base')
      const created: KnowledgeBase = await res.json()
      await get().loadKnowledgeBases()
      await get().selectKb(created.id)
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to create KB' })
    }
  },

  loadDocuments: async (kbId) => {
    try {
      const res = await fetch(`${API_BASE}/knowledge-bases/${kbId}/documents`)
      if (!res.ok) return
      const data = await res.json()
      set({ documents: data.documents || [] })
    } catch {
      // ignore
    }
  },

  loadLogs: async (kbId) => {
    try {
      const res = await fetch(`${API_BASE}/knowledge-bases/${kbId}/retrieval-logs`)
      if (!res.ok) return
      const data = await res.json()
      set({ logs: data.logs || [] })
    } catch {
      // ignore
    }
  },

  uploadFile: async (file) => {
    const kbId = get().selectedKbId
    set({ ingesting: true, error: null })
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('title', file.name)
      const res = await fetch(`${API_BASE}/knowledge-bases/${kbId}/documents/upload`, {
        method: 'POST',
        body: form
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Upload failed (${res.status})`)
      }
      const doc = await res.json()
      await Promise.all([get().loadDocuments(kbId), get().loadKnowledgeBases()])
      return `${doc.title}: ${doc.status} (${doc.chunk_count} chunks, v${doc.version})`
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Upload failed' })
      return null
    } finally {
      set({ ingesting: false })
    }
  },

  indexCurrentPage: async () => {
    const kbId = get().selectedKbId
    set({ ingesting: true, error: null })
    try {
      const page = await window.orbit.page.getContext()
      if (!page || !page.url || page.url === 'orbit://newtab') {
        throw new Error('Open a webpage first to index it.')
      }
      const res = await fetch(`${API_BASE}/knowledge-bases/${kbId}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: page.title || page.url,
          source_type: 'webpage',
          source_uri: page.url,
          content: page.textContent || ''
        })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Indexing failed (${res.status})`)
      }
      const doc = await res.json()
      await Promise.all([get().loadDocuments(kbId), get().loadKnowledgeBases()])
      return `${doc.title}: ${doc.status} (${doc.chunk_count} chunks, v${doc.version})`
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Indexing failed' })
      return null
    } finally {
      set({ ingesting: false })
    }
  },

  deleteDocument: async (docId) => {
    const kbId = get().selectedKbId
    try {
      await fetch(`${API_BASE}/knowledge-bases/${kbId}/documents/${docId}`, { method: 'DELETE' })
      await Promise.all([get().loadDocuments(kbId), get().loadKnowledgeBases()])
    } catch {
      // ignore
    }
  },

  queryKb: async (query) => {
    const kbId = get().selectedKbId
    if (!query.trim()) return
    set({ loading: true, error: null })
    try {
      const res = await fetch(`${API_BASE}/knowledge-bases/${kbId}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim(), top_k: 5 })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Query failed (${res.status})`)
      }
      const result: RAGQueryResult = await res.json()
      set({ lastResult: result })
      await get().loadLogs(kbId)
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Query failed' })
    } finally {
      set({ loading: false })
    }
  }
}))
