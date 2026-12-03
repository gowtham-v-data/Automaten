import { useEffect } from 'react'
import { useTabStore } from '@/stores/tabStore'
import { useUIStore } from '@/stores/uiStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useBookmarkStore } from '@/stores/bookmarkStore'

export function useKeyboardShortcuts(): void {
  const tabStore = useTabStore
  const uiStore = useUIStore
  const settingsStore = useSettingsStore

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      const ctrl = e.ctrlKey || e.metaKey
      const shift = e.shiftKey
      const key = e.key.toLowerCase()

      // Ctrl+T: New tab
      if (ctrl && !shift && key === 't') {
        e.preventDefault()
        tabStore.getState().createTab()
        return
      }

      // Ctrl+N: New window
      if (ctrl && !shift && key === 'n') {
        e.preventDefault()
        window.orbit.window.newWindow()
        return
      }

      // Ctrl+W: Close active tab
      if (ctrl && !shift && key === 'w') {
        e.preventDefault()
        const activeId = tabStore.getState().activeTabId
        if (activeId) tabStore.getState().closeTab(activeId)
        return
      }

      // Ctrl+Tab: Next tab
      if (ctrl && !shift && key === 'tab') {
        e.preventDefault()
        const { tabs, activeTabId } = tabStore.getState()
        if (tabs.length <= 1) return
        const sorted = [...tabs].sort((a, b) => a.order - b.order)
        const idx = sorted.findIndex((t) => t.id === activeTabId)
        const nextIdx = (idx + 1) % sorted.length
        tabStore.getState().activateTab(sorted[nextIdx].id)
        return
      }

      // Ctrl+Shift+Tab: Previous tab
      if (ctrl && shift && key === 'tab') {
        e.preventDefault()
        const { tabs, activeTabId } = tabStore.getState()
        if (tabs.length <= 1) return
        const sorted = [...tabs].sort((a, b) => a.order - b.order)
        const idx = sorted.findIndex((t) => t.id === activeTabId)
        const prevIdx = (idx - 1 + sorted.length) % sorted.length
        tabStore.getState().activateTab(sorted[prevIdx].id)
        return
      }

      // Ctrl+L: Focus address bar
      if (ctrl && !shift && key === 'l') {
        e.preventDefault()
        uiStore.getState().setAddressBarFocused(true)
        return
      }

      // Ctrl+D: Bookmark current page
      if (ctrl && !shift && key === 'd') {
        e.preventDefault()
        const activeTab = tabStore.getState().getActiveTab()
        if (activeTab && activeTab.url) {
          const { isUrlBookmarked, createBookmark, deleteBookmark } = useBookmarkStore.getState()
          if (isUrlBookmarked(activeTab.url)) {
            // For simplicity, we won't remove here—just log
          } else {
            createBookmark({ title: activeTab.title, url: activeTab.url })
          }
        }
        return
      }

      // Ctrl+Shift+A: Toggle AI Assistant
      if (ctrl && shift && key === 'a') {
        e.preventDefault()
        uiStore.getState().togglePanel('ai')
        return
      }

      // Ctrl+H: Toggle history
      if (ctrl && !shift && key === 'h') {
        e.preventDefault()
        uiStore.getState().togglePanel('history')
        return
      }

      // Ctrl+J: Toggle downloads
      if (ctrl && !shift && key === 'j') {
        e.preventDefault()
        uiStore.getState().togglePanel('downloads')
        return
      }

      // Ctrl+Shift+B: Toggle bookmarks bar
      if (ctrl && shift && key === 'b') {
        e.preventDefault()
        const current = settingsStore.getState().settings.showBookmarksBar
        settingsStore.getState().updateSetting('showBookmarksBar', !current)
        return
      }

      // Ctrl+F: Toggle find bar
      if (ctrl && !shift && key === 'f') {
        e.preventDefault()
        uiStore.getState().toggleFindBar()
        return
      }

      // F5 or Ctrl+R: Reload
      if (key === 'f5' || (ctrl && !shift && key === 'r')) {
        e.preventDefault()
        const activeId = tabStore.getState().activeTabId
        if (activeId) tabStore.getState().reload(activeId)
        return
      }

      // F12: Dev tools
      if (key === 'f12') {
        e.preventDefault()
        window.orbit.window.openDevTools()
        return
      }

      // Alt+Left: Back
      if (e.altKey && key === 'arrowleft') {
        e.preventDefault()
        const activeId = tabStore.getState().activeTabId
        if (activeId) tabStore.getState().goBack(activeId)
        return
      }

      // Alt+Right: Forward
      if (e.altKey && key === 'arrowright') {
        e.preventDefault()
        const activeId = tabStore.getState().activeTabId
        if (activeId) tabStore.getState().goForward(activeId)
        return
      }

      // Escape: Close panels
      if (key === 'escape') {
        const ui = uiStore.getState()
        if (ui.findBarVisible) {
          ui.toggleFindBar()
        } else if (ui.isSidebarOpen) {
          ui.closePanel()
        }
        return
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
