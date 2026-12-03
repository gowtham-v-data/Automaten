import { create } from 'zustand'
import type { HistoryEntry } from '@shared/types'

interface HistoryState {
  entries: HistoryEntry[]
  searchQuery: string
  loaded: boolean
  load: () => Promise<void>
  search: (query: string) => Promise<void>
  deleteEntry: (id: string) => Promise<void>
  clearAll: () => Promise<void>
}

export const useHistoryStore = create<HistoryState>((set) => ({
  entries: [],
  searchQuery: '',
  loaded: false,

  load: async () => {
    try {
      const entries = await window.orbit.history.getRecent(200)
      set({ entries, loaded: true, searchQuery: '' })
    } catch (err) {
      console.error('Failed to load history:', err)
    }
  },

  search: async (query) => {
    try {
      set({ searchQuery: query })
      if (!query.trim()) {
        const entries = await window.orbit.history.getRecent(200)
        set({ entries })
      } else {
        const entries = await window.orbit.history.search(query)
        set({ entries })
      }
    } catch (err) {
      console.error('Failed to search history:', err)
    }
  },

  deleteEntry: async (id) => {
    try {
      await window.orbit.history.delete(id)
      set((state) => ({ entries: state.entries.filter((e) => e.id !== id) }))
    } catch (err) {
      console.error('Failed to delete history entry:', err)
    }
  },

  clearAll: async () => {
    try {
      await window.orbit.history.clear()
      set({ entries: [] })
    } catch (err) {
      console.error('Failed to clear history:', err)
    }
  }
}))
