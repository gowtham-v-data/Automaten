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
    const runShortcutAction = (action: string): void => {
      switch (action) {
        case 'new-tab':
          tabStore.getState().createTab()
          break
        case 'new-window':
          window.orbit.window.newWindow()
          break
        case 'close-tab': {
          const activeId = tabStore.getState().activeTabId
          if (activeId) tabStore.getState().closeTab(activeId)
          break
        }
        case 'next-tab': {
          const { tabs, activeTabId } = tabStore.getState()
          if (tabs.length <= 1) return
          const sorted = [...tabs].sort((a, b) => a.order - b.order)
          const idx = sorted.findIndex((t) => t.id === activeTabId)
          tabStore.getState().activateTab(sorted[(idx + 1) % sorted.length].id)
          break
        }
        case 'prev-tab': {
          const { tabs, activeTabId } = tabStore.getState()
          if (tabs.length <= 1) return
          const sorted = [...tabs].sort((a, b) => a.order - b.order)
          const idx = sorted.findIndex((t) => t.id === activeTabId)
          tabStore.getState().activateTab(sorted[(idx - 1 + sorted.length) % sorted.length].id)
          break
        }
        case 'focus-address':
          uiStore.getState().setAddressBarFocused(true)
          break
        case 'bookmark': {
          const activeTab = tabStore.getState().getActiveTab()
          if (activeTab && activeTab.url) {
            const { isUrlBookmarked, createBookmark } = useBookmarkStore.getState()
            if (!isUrlBookmarked(activeTab.url)) {
              createBookmark({ title: activeTab.title, url: activeTab.url })
            }
          }
          break
        }
        case 'toggle-ai':
          uiStore.getState().togglePanel('ai')
          break
        case 'toggle-history':
          uiStore.getState().togglePanel('history')
          break
        case 'toggle-downloads':
          uiStore.getState().togglePanel('downloads')
          break
        case 'toggle-bookmarks-bar': {
          const current = settingsStore.getState().settings.showBookmarksBar
          settingsStore.getState().updateSetting('showBookmarksBar', !current)
          break
        }
        case 'toggle-find':
          uiStore.getState().toggleFindBar()
          break
        case 'toggle-voice':
          window.dispatchEvent(new CustomEvent('automaten:toggle-voice'))
          break
        case 'reload': {
          const activeId = tabStore.getState().activeTabId
          if (activeId) tabStore.getState().reload(activeId)
          break
        }
        case 'devtools':
          window.orbit.window.openDevTools()
          break
        case 'back': {
          const activeId = tabStore.getState().activeTabId
          if (activeId) tabStore.getState().goBack(activeId)
          break
        }
        case 'forward': {
          const activeId = tabStore.getState().activeTabId
          if (activeId) tabStore.getState().goForward(activeId)
          break
        }
      }
    }

    const handleKeyDown = (e: KeyboardEvent): void => {
      const ctrl = e.ctrlKey || e.metaKey
      const shift = e.shiftKey
      const key = e.key.toLowerCase()

      if (ctrl && !shift && key === 't') { e.preventDefault(); runShortcutAction('new-tab'); return }
      if (ctrl && !shift && key === 'n') { e.preventDefault(); runShortcutAction('new-window'); return }
      if (ctrl && !shift && key === 'w') { e.preventDefault(); runShortcutAction('close-tab'); return }
      if (ctrl && !shift && key === 'tab') { e.preventDefault(); runShortcutAction('next-tab'); return }
      if (ctrl && shift && key === 'tab') { e.preventDefault(); runShortcutAction('prev-tab'); return }
      if (ctrl && !shift && key === 'l') { e.preventDefault(); runShortcutAction('focus-address'); return }
      if (ctrl && !shift && key === 'd') { e.preventDefault(); runShortcutAction('bookmark'); return }
      if (ctrl && shift && key === 'a') { e.preventDefault(); runShortcutAction('toggle-ai'); return }
      if (ctrl && shift && key === 'm') { e.preventDefault(); runShortcutAction('toggle-voice'); return }
      if (ctrl && !shift && key === 'h') { e.preventDefault(); runShortcutAction('toggle-history'); return }
      if (ctrl && !shift && key === 'j') { e.preventDefault(); runShortcutAction('toggle-downloads'); return }
      if (ctrl && shift && key === 'b') { e.preventDefault(); runShortcutAction('toggle-bookmarks-bar'); return }
      if (ctrl && !shift && key === 'f') { e.preventDefault(); runShortcutAction('toggle-find'); return }
      if (key === 'f5' || (ctrl && !shift && key === 'r')) { e.preventDefault(); runShortcutAction('reload'); return }
      if (key === 'f12') { e.preventDefault(); runShortcutAction('devtools'); return }
      if (e.altKey && key === 'arrowleft') { e.preventDefault(); runShortcutAction('back'); return }
      if (e.altKey && key === 'arrowright') { e.preventDefault(); runShortcutAction('forward'); return }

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
    const unsubIpc = window.orbit?.window?.onShortcut ? window.orbit.window.onShortcut(runShortcutAction) : () => {}
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      unsubIpc()
    }
  }, [])
}
