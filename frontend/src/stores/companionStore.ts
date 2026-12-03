import { create } from 'zustand'

import { API_BASE } from '@/lib/api'

export interface Companion {
  id: string
  name: string
  description: string
  avatar: string
  system_instructions: string
  personality: string
  model_config_id: string | null
  tools: string[]
  permissions: Record<string, unknown>
  memory_enabled: boolean
  max_steps: number
  is_archived: boolean
  role?: string
  theme_color?: string
  skills?: string[]
  created_at: number
  updated_at: number
}

export interface CompanionConversation {
  id: string
  agent_id: string
  title: string
  created_at: number
  updated_at: number
}

export interface CompanionMessage {
  id: string
  conversation_id: string
  agent_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: number
}

export interface CompanionMemory {
  id: string
  agent_id: string
  memory_key: string
  memory_value: string
  created_at: number
  updated_at: number
}

interface CompanionState {
  companions: Companion[]
  selectedCompanionId: string | null
  conversations: CompanionConversation[]
  activeConversationId: string | null
  messages: CompanionMessage[]
  memories: CompanionMemory[]
  loading: boolean
  sending: boolean
  error: string | null

  loadCompanions: (includeArchived?: boolean) => Promise<void>
  selectCompanion: (id: string | null) => Promise<void>
  createCompanion: (data: Partial<Companion>) => Promise<Companion | null>
  updateCompanion: (id: string, data: Partial<Companion>) => Promise<Companion | null>
  duplicateCompanion: (id: string) => Promise<void>
  deleteCompanion: (id: string) => Promise<void>

  loadConversations: (agentId: string) => Promise<void>
  selectConversation: (agentId: string, convId: string | null) => Promise<void>
  deleteConversation: (agentId: string, convId: string) => Promise<void>
  sendMessage: (text: string, includePageContext: boolean) => Promise<void>

  loadMemories: (agentId: string) => Promise<void>
  addMemory: (agentId: string, key: string, value: string) => Promise<void>
  deleteMemory: (agentId: string, memoryId: string) => Promise<void>
}

export const useCompanionStore = create<CompanionState>((set, get) => ({
  companions: [],
  selectedCompanionId: null,
  conversations: [],
  activeConversationId: null,
  messages: [],
  memories: [],
  loading: false,
  sending: false,
  error: null,

  loadCompanions: async (includeArchived = false) => {
    set({ loading: true, error: null })
    try {
      const res = await fetch(`${API_BASE}/agents?include_archived=${includeArchived}`)
      if (!res.ok) throw new Error(`Failed to load companions (${res.status})`)
      const data = await res.json()
      set({ companions: data.agents || [] })
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to load companions' })
    } finally {
      set({ loading: false })
    }
  },

  selectCompanion: async (id) => {
    set({
      selectedCompanionId: id,
      activeConversationId: null,
      conversations: [],
      messages: [],
      memories: [],
      error: null
    })
    if (!id) return
    await Promise.all([get().loadConversations(id), get().loadMemories(id)])
  },

  createCompanion: async (data) => {
    try {
      const res = await fetch(`${API_BASE}/agents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'Failed to create companion')
      }
      const created: Companion = await res.json()
      await get().loadCompanions()
      return created
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to create companion' })
      return null
    }
  },

  updateCompanion: async (id, data) => {
    try {
      const res = await fetch(`${API_BASE}/agents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      if (!res.ok) throw new Error('Failed to update companion')
      const updated: Companion = await res.json()
      set((s) => ({
        companions: s.companions.map((c) => (c.id === id ? updated : c))
      }))
      return updated
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to update companion' })
      return null
    }
  },

  duplicateCompanion: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/agents/${id}/duplicate`, { method: 'POST' })
      if (res.ok) await get().loadCompanions()
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to duplicate companion' })
    }
  },

  deleteCompanion: async (id) => {
    try {
      const res = await fetch(`${API_BASE}/agents/${id}`, { method: 'DELETE' })
      if (res.ok) {
        if (get().selectedCompanionId === id) {
          set({ selectedCompanionId: null, conversations: [], messages: [], memories: [] })
        }
        await get().loadCompanions()
      }
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to delete companion' })
    }
  },

  loadConversations: async (agentId) => {
    try {
      const res = await fetch(`${API_BASE}/agents/${agentId}/conversations`)
      if (!res.ok) return
      const data = await res.json()
      const convs: CompanionConversation[] = data.conversations || []
      set({ conversations: convs })
      if (convs.length > 0 && !get().activeConversationId) {
        await get().selectConversation(agentId, convs[0].id)
      }
    } catch {
      // ignore
    }
  },

  selectConversation: async (agentId, convId) => {
    set({ activeConversationId: convId, messages: [] })
    if (!convId) return
    try {
      const res = await fetch(`${API_BASE}/agents/${agentId}/conversations/${convId}/messages`)
      if (!res.ok) return
      const data = await res.json()
      set({ messages: data.messages || [] })
    } catch {
      // ignore
    }
  },

  deleteConversation: async (agentId, convId) => {
    try {
      await fetch(`${API_BASE}/agents/${agentId}/conversations/${convId}`, { method: 'DELETE' })
      set((s) => ({
        conversations: s.conversations.filter((c) => c.id !== convId),
        activeConversationId: s.activeConversationId === convId ? null : s.activeConversationId,
        messages: s.activeConversationId === convId ? [] : s.messages
      }))
    } catch {
      // ignore
    }
  },

  sendMessage: async (text, includePageContext) => {
    const agentId = get().selectedCompanionId
    if (!agentId || !text.trim()) return

    set({ sending: true, error: null })
    const tempUser: CompanionMessage = {
      id: `temp-${Date.now()}`,
      conversation_id: get().activeConversationId || '',
      agent_id: agentId,
      role: 'user',
      content: text.trim(),
      created_at: Date.now()
    }
    set((s) => ({ messages: [...s.messages, tempUser] }))

    try {
      const pageContext = includePageContext ? await window.orbit.page.getContext() : null
      const res = await fetch(`${API_BASE}/agents/${agentId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text.trim(),
          conversation_id: get().activeConversationId,
          page_context: pageContext
        })
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Companion error (${res.status})`)
      }

      const data = await res.json()
      set((s) => ({
        activeConversationId: data.conversation_id,
        messages: [
          ...s.messages.filter((m) => m.id !== tempUser.id),
          data.user_message,
          data.assistant_message
        ]
      }))
      await Promise.all([get().loadConversations(agentId), get().loadMemories(agentId)])
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to execute companion' })
    } finally {
      set({ sending: false })
    }
  },

  loadMemories: async (agentId) => {
    try {
      const res = await fetch(`${API_BASE}/agents/${agentId}/memory`)
      if (!res.ok) return
      const data = await res.json()
      set({ memories: data.memories || [] })
    } catch {
      // ignore
    }
  },

  addMemory: async (agentId, key, value) => {
    try {
      const res = await fetch(`${API_BASE}/agents/${agentId}/memory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memory_key: key, memory_value: value })
      })
      if (res.ok) await get().loadMemories(agentId)
    } catch {
      // ignore
    }
  },

  deleteMemory: async (agentId, memoryId) => {
    try {
      await fetch(`${API_BASE}/agents/${agentId}/memory/${memoryId}`, { method: 'DELETE' })
      set((s) => ({ memories: s.memories.filter((m) => m.id !== memoryId) }))
    } catch {
      // ignore
    }
  }
}))
