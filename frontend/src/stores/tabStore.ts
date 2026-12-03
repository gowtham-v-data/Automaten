import { create } from 'zustand'
import type { TabInfo } from '@shared/types'

interface TabState {
  tabs: TabInfo[]
  activeTabId: string | null
  initialized: boolean
  init: () => void
  createTab: (url?: string) => Promise<void>
  closeTab: (tabId: string) => Promise<void>
  activateTab: (tabId: string) => Promise<void>
  navigateTab: (tabId: string, url: string) => Promise<void>
  goBack: (tabId: string) => Promise<void>
  goForward: (tabId: string) => Promise<void>
  reload: (tabId: string) => Promise<void>
  stop: (tabId: string) => Promise<void>
  pinTab: (tabId: string) => Promise<void>
  unpinTab: (tabId: string) => Promise<void>
  muteTab: (tabId: string) => Promise<void>
  unmuteTab: (tabId: string) => Promise<void>
  duplicateTab: (tabId: string) => Promise<void>
  getActiveTab: () => TabInfo | undefined
}

export const useTabStore = create<TabState>((set, get) => ({
  tabs: [],
  activeTabId: null,
  initialized: false,

  init: () => {
    if (get().initialized) return
    set({ initialized: true })

    // Load initial tabs
    window.orbit.tabs.getAll().then((tabs) => {
      const active = tabs.find((t) => t.isActive)
      set({ tabs, activeTabId: active?.id || null })
    }).catch(console.error)

    // Register IPC event listeners
    window.orbit.tabs.onCreated((tab) => {
      set((state) => ({
        tabs: [...state.tabs.filter((t) => t.id !== tab.id), tab]
      }))
    })

    window.orbit.tabs.onClosed((tabId) => {
      set((state) => ({
        tabs: state.tabs.filter((t) => t.id !== tabId),
        activeTabId: state.activeTabId === tabId ? null : state.activeTabId
      }))
    })

    window.orbit.tabs.onUpdated((updatedTab) => {
      set((state) => ({
        tabs: state.tabs.map((t) => (t.id === updatedTab.id ? updatedTab : t))
      }))
    })

    window.orbit.tabs.onActivated((tabId) => {
      set({ activeTabId: tabId })
    })
  },

  createTab: async (url?) => {
    try {
      await window.orbit.tabs.create(url)
    } catch (err) {
      console.error('Failed to create tab:', err)
    }
  },

  closeTab: async (tabId) => {
    try {
      await window.orbit.tabs.close(tabId)
    } catch (err) {
      console.error('Failed to close tab:', err)
    }
  },

  activateTab: async (tabId) => {
    try {
      await window.orbit.tabs.activate(tabId)
    } catch (err) {
      console.error('Failed to activate tab:', err)
    }
  },

  navigateTab: async (tabId, url) => {
    try {
      await window.orbit.tabs.navigate(tabId, url)
    } catch (err) {
      console.error('Failed to navigate tab:', err)
    }
  },

  goBack: async (tabId) => {
    try { await window.orbit.tabs.goBack(tabId) } catch (err) { console.error(err) }
  },
  goForward: async (tabId) => {
    try { await window.orbit.tabs.goForward(tabId) } catch (err) { console.error(err) }
  },
  reload: async (tabId) => {
    try { await window.orbit.tabs.reload(tabId) } catch (err) { console.error(err) }
  },
  stop: async (tabId) => {
    try { await window.orbit.tabs.stop(tabId) } catch (err) { console.error(err) }
  },
  pinTab: async (tabId) => {
    try { await window.orbit.tabs.pin(tabId) } catch (err) { console.error(err) }
  },
  unpinTab: async (tabId) => {
    try { await window.orbit.tabs.unpin(tabId) } catch (err) { console.error(err) }
  },
  muteTab: async (tabId) => {
    try { await window.orbit.tabs.mute(tabId) } catch (err) { console.error(err) }
  },
  unmuteTab: async (tabId) => {
    try { await window.orbit.tabs.unmute(tabId) } catch (err) { console.error(err) }
  },
  duplicateTab: async (tabId) => {
    try { await window.orbit.tabs.duplicate(tabId) } catch (err) { console.error(err) }
  },

  getActiveTab: () => {
    const { tabs, activeTabId } = get()
    return tabs.find((t) => t.id === activeTabId)
  }
}))
