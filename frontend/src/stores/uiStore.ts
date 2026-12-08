import { create } from 'zustand'

type SidebarPanel = 'ai' | 'companions' | 'multi-agent' | 'rag' | 'coding' | 'integrations' | 'marketplace' | 'research' | 'mcp' | 'routines' | 'library' | 'history' | 'downloads' | 'bookmarks' | 'settings'

interface UIState {
  sidebarPanel: SidebarPanel | null
  isSidebarOpen: boolean
  findBarVisible: boolean
  addressBarFocused: boolean
  overlayOpen: boolean
  openPanel: (panel: SidebarPanel) => void
  closePanel: () => void
  togglePanel: (panel: SidebarPanel) => void
  toggleFindBar: () => void
  setAddressBarFocused: (focused: boolean) => void
  setOverlayOpen: (open: boolean) => void
}

export const useUIStore = create<UIState>((set, get) => ({
  sidebarPanel: null,
  isSidebarOpen: false,
  findBarVisible: false,
  addressBarFocused: false,
  overlayOpen: false,

  openPanel: (panel) => set({ sidebarPanel: panel, isSidebarOpen: true }),

  closePanel: () => set({ sidebarPanel: null, isSidebarOpen: false }),

  togglePanel: (panel) => {
    const { sidebarPanel, isSidebarOpen } = get()
    if (isSidebarOpen && sidebarPanel === panel) {
      set({ sidebarPanel: null, isSidebarOpen: false })
    } else {
      set({ sidebarPanel: panel, isSidebarOpen: true })
    }
  },

  toggleFindBar: () => set((state) => ({ findBarVisible: !state.findBarVisible })),

  setAddressBarFocused: (focused) => set({ addressBarFocused: focused }),

  setOverlayOpen: (open) => set({ overlayOpen: open })
}))
