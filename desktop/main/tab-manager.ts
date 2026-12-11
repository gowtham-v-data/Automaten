import { BrowserWindow, WebContentsView, Menu, clipboard } from 'electron'
import type { TabInfo, ContentBounds } from '@shared/types'
import { IPC, SEARCH_ENGINES } from '@shared/types'
import type { HistoryStore } from './history-store'
import type { SettingsStore } from './settings-store'
import type { SessionManager } from './session-manager'
import type { ProfileManager } from './profile-manager'

export class TabManager {
  private tabs: Map<string, { view: WebContentsView; info: TabInfo }> = new Map()
  private tabOrder: string[] = []
  private activeTabId: string | null = null
  private contentBounds: ContentBounds = { x: 0, y: 110, width: 1280, height: 690 }
  private tabsInitialized: boolean = false
  private mainWindow: BrowserWindow
  private historyStore: HistoryStore
  private settingsStore: SettingsStore
  private sessionManager: SessionManager | null = null
  private profileManager: ProfileManager | null = null

  constructor(
    mainWindow: BrowserWindow,
    historyStore: HistoryStore,
    settingsStore: SettingsStore
  ) {
    this.mainWindow = mainWindow
    this.historyStore = historyStore
    this.settingsStore = settingsStore
  }

  setSessionManager(sessionManager: SessionManager): void {
    this.sessionManager = sessionManager
  }

  setProfileManager(profileManager: ProfileManager): void {
    this.profileManager = profileManager
  }

  createTab(url?: string): TabInfo {
    const id = crypto.randomUUID()
    const resolvedUrl = url ? this.resolveUrl(url) : ''
    const activeProfile = this.profileManager?.getCurrent()
    const partition = activeProfile
      ? activeProfile.isIncognito
        ? `incognito-${activeProfile.id}`
        : `persist:${activeProfile.id}`
      : 'persist:default'

    const view = new WebContentsView({
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        partition,
      }
    })

    const info: TabInfo = {
      id,
      url: resolvedUrl,
      title: 'New Tab',
      favicon: '',
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
      isActive: false,
      isPinned: false,
      isMuted: false,
      isAudible: false,
      groupId: null,
      order: this.tabOrder.length
    }

    this.tabs.set(id, { view, info })
    this.tabOrder.push(id)

    // Set up webContents event listeners
    const wc = view.webContents

    // Native right-click context menu on webpages (Back, Forward, Reload, Copy, Paste, Copy Link)
    wc.on('context-menu', (_e, params) => {
      const items: Electron.MenuItemConstructorOptions[] = [
        { label: 'Back', enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() },
        { label: 'Forward', enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() },
        { label: 'Reload', click: () => wc.reload() },
        { type: 'separator' },
      ]
      if (params.linkURL) {
        items.push({
          label: 'Copy Link Address',
          click: () => clipboard.writeText(params.linkURL),
        })
        items.push({ type: 'separator' })
      }
      if (params.isEditable) {
        items.push({ role: 'cut', enabled: params.editFlags.canCut })
      }
      items.push({ role: 'copy', enabled: params.editFlags.canCopy || !!params.selectionText })
      if (params.isEditable) {
        items.push({ role: 'paste', enabled: params.editFlags.canPaste })
      }
      items.push({ role: 'selectAll' })
      Menu.buildFromTemplate(items).popup({ window: this.mainWindow })
    })

    // Forward browser shortcuts from focused WebContentsView to mainWindow renderer
    wc.on('before-input-event', (event, input) => {
      if (input.type !== 'keyDown') return
      const ctrl = input.control || input.meta
      const shift = input.shift
      const alt = input.alt
      const key = input.key.toLowerCase()

      let action: string | null = null
      if (ctrl && !shift && key === 't') action = 'new-tab'
      else if (ctrl && !shift && key === 'w') action = 'close-tab'
      else if (ctrl && !shift && key === 'n') action = 'new-window'
      else if (ctrl && !shift && key === 'tab') action = 'next-tab'
      else if (ctrl && shift && key === 'tab') action = 'prev-tab'
      else if (ctrl && !shift && key === 'l') action = 'focus-address'
      else if (ctrl && !shift && key === 'd') action = 'bookmark'
      else if (ctrl && shift && key === 'a') action = 'toggle-ai'
      else if (ctrl && !shift && key === 'h') action = 'toggle-history'
      else if (ctrl && !shift && key === 'j') action = 'toggle-downloads'
      else if (ctrl && shift && key === 'b') action = 'toggle-bookmarks-bar'
      else if (ctrl && !shift && key === 'f') action = 'toggle-find'
      else if (key === 'f5' || (ctrl && !shift && key === 'r')) action = 'reload'
      else if (key === 'f12') action = 'devtools'
      else if (alt && key === 'arrowleft') action = 'back'
      else if (alt && key === 'arrowright') action = 'forward'

      if (action) {
        event.preventDefault()
        if (!this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send(IPC.WINDOW_SHORTCUT, action)
        }
      }
    })

    wc.on('did-start-loading', () => {
      info.isLoading = true
      this.notifyTabUpdated(info)
    })

    wc.on('did-stop-loading', () => {
      info.isLoading = false
      info.canGoBack = wc.navigationHistory.canGoBack()
      info.canGoForward = wc.navigationHistory.canGoForward()
      this.notifyTabUpdated(info)
    })

    wc.on('did-navigate', (_event, navUrl) => {
      info.url = navUrl
      info.canGoBack = wc.navigationHistory.canGoBack()
      info.canGoForward = wc.navigationHistory.canGoForward()
      this.notifyTabUpdated(info)
      // Add to history after a short delay to let title update
      setTimeout(() => {
        this.historyStore.addEntry(info.url, info.title, info.favicon || null)
      }, 500)
    })

    wc.on('did-navigate-in-page', (_event, navUrl, isMainFrame) => {
      if (!isMainFrame) return
      info.url = navUrl
      info.canGoBack = wc.navigationHistory.canGoBack()
      info.canGoForward = wc.navigationHistory.canGoForward()
      this.notifyTabUpdated(info)
    })

    wc.on('page-title-updated', (_event, title) => {
      info.title = title
      this.notifyTabUpdated(info)
    })

    wc.on('page-favicon-updated', (_event, favicons) => {
      if (favicons.length > 0) {
        info.favicon = favicons[0]
        this.notifyTabUpdated(info)
      }
    })

    wc.on('media-started-playing', () => {
      info.isAudible = true
      this.notifyTabUpdated(info)
    })

    wc.on('media-paused', () => {
      info.isAudible = false
      this.notifyTabUpdated(info)
    })

    wc.on('did-fail-load', (_event, errorCode, errorDescription) => {
      // Ignore cancelled loads (e.g., user navigated away)
      if (errorCode === -3) return
      console.error(`Tab ${id} failed to load: ${errorDescription} (${errorCode})`)
      info.isLoading = false
      this.notifyTabUpdated(info)
    })

    // Handle new window requests (e.g., target="_blank")
    wc.setWindowOpenHandler(({ url: newUrl }) => {
      this.createTab(newUrl)
      return { action: 'deny' }
    })

    // Load URL if provided
    if (resolvedUrl) {
      wc.loadURL(resolvedUrl).catch((err) => {
        console.error(`Failed to load URL in tab ${id}:`, err)
      })
    }

    // Activate the new tab
    this.activateTab(id)

    // Notify renderer
    this.mainWindow.webContents.send(IPC.TAB_CREATED, { ...info })

    return { ...info }
  }

  activateTab(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) return

    // Deactivate current tab
    if (this.activeTabId && this.activeTabId !== tabId) {
      const currentTab = this.tabs.get(this.activeTabId)
      if (currentTab) {
        try {
          this.mainWindow.contentView.removeChildView(currentTab.view)
        } catch {
          // View might not be attached
        }
        currentTab.info.isActive = false
        this.notifyTabUpdated(currentTab.info)
      }
    }

    // Activate new tab
    if (tab.info.url) {
      this.mainWindow.contentView.addChildView(tab.view)
      tab.view.setBounds(this.contentBounds)
    }
    tab.info.isActive = true
    this.activeTabId = tabId

    this.notifyTabUpdated(tab.info)
    this.mainWindow.webContents.send(IPC.TAB_ACTIVATED, tabId)

    // Focus the tab's web contents if it has content
    if (tab.info.url) {
      tab.view.webContents.focus()
    }
  }

  closeTab(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) return

    const orderIndex = this.tabOrder.indexOf(tabId)

    // If this is the only tab, create a new one first
    if (this.tabs.size === 1) {
      this.createTab()
    } else if (tabId === this.activeTabId) {
      // Activate adjacent tab (prefer right, then left)
      const nextIndex = orderIndex < this.tabOrder.length - 1 ? orderIndex + 1 : orderIndex - 1
      if (nextIndex >= 0 && nextIndex < this.tabOrder.length) {
        this.activateTab(this.tabOrder[nextIndex])
      }
    }

    // Remove view from window
    try {
      this.mainWindow.contentView.removeChildView(tab.view)
    } catch {
      // View might not be attached
    }

    // Destroy web contents
    tab.view.webContents.close()

    // Remove from tracking
    this.tabs.delete(tabId)
    this.tabOrder.splice(orderIndex, 1)

    // Update order for remaining tabs
    this.tabOrder.forEach((id, idx) => {
      const t = this.tabs.get(id)
      if (t) t.info.order = idx
    })

    // Notify renderer
    this.mainWindow.webContents.send(IPC.TAB_CLOSED, tabId)
  }

  navigateTab(tabId: string, url: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) return

    const resolvedUrl = this.resolveUrl(url)
    if (!resolvedUrl) return

    // If the tab was showing new tab page (empty URL), we need to add its view
    if (!tab.info.url && tab.info.isActive) {
      this.mainWindow.contentView.addChildView(tab.view)
      tab.view.setBounds(this.contentBounds)
    }

    tab.info.url = resolvedUrl
    tab.view.webContents.loadURL(resolvedUrl).catch((err) => {
      console.error(`Failed to navigate tab ${tabId}:`, err)
    })
  }

  goBack(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (tab && tab.view.webContents.navigationHistory.canGoBack()) {
      tab.view.webContents.goBack()
    }
  }

  goForward(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (tab && tab.view.webContents.navigationHistory.canGoForward()) {
      tab.view.webContents.goForward()
    }
  }

  reload(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (tab) tab.view.webContents.reload()
  }

  stop(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (tab) tab.view.webContents.stop()
  }

  pinTab(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) return
    tab.info.isPinned = true
    // Move pinned tabs to the front
    const idx = this.tabOrder.indexOf(tabId)
    if (idx > 0) {
      this.tabOrder.splice(idx, 1)
      const lastPinnedIdx = this.tabOrder.findIndex(
        (id) => !this.tabs.get(id)?.info.isPinned
      )
      this.tabOrder.splice(lastPinnedIdx === -1 ? 0 : lastPinnedIdx, 0, tabId)
      this.updateTabOrders()
    }
    this.notifyTabUpdated(tab.info)
  }

  unpinTab(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) return
    tab.info.isPinned = false
    this.notifyTabUpdated(tab.info)
  }

  muteTab(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) return
    tab.view.webContents.setAudioMuted(true)
    tab.info.isMuted = true
    this.notifyTabUpdated(tab.info)
  }

  unmuteTab(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (!tab) return
    tab.view.webContents.setAudioMuted(false)
    tab.info.isMuted = false
    this.notifyTabUpdated(tab.info)
  }

  moveTab(tabId: string, toIndex: number): void {
    const fromIndex = this.tabOrder.indexOf(tabId)
    if (fromIndex === -1 || toIndex < 0 || toIndex >= this.tabOrder.length) return
    this.tabOrder.splice(fromIndex, 1)
    this.tabOrder.splice(toIndex, 0, tabId)
    this.updateTabOrders()
  }

  duplicateTab(tabId: string): TabInfo {
    const tab = this.tabs.get(tabId)
    const url = tab?.info.url || undefined
    return this.createTab(url)
  }

  getAllTabs(): TabInfo[] {
    return this.tabOrder
      .map((id) => this.tabs.get(id)?.info)
      .filter((info): info is TabInfo => !!info)
  }

  getActiveTabId(): string | null {
    return this.activeTabId
  }

  getActiveTabView(): { view: WebContentsView; info: TabInfo } | null {
    if (!this.activeTabId) return null
    return this.tabs.get(this.activeTabId) || null
  }

  setZoom(tabId: string, level: number): void {
    const tab = this.tabs.get(tabId)
    if (tab) tab.view.webContents.setZoomFactor(level / 100)
  }

  getZoom(tabId: string): number {
    const tab = this.tabs.get(tabId)
    if (!tab) return 100
    return Math.round(tab.view.webContents.getZoomFactor() * 100)
  }

  updateContentBounds(bounds: ContentBounds): void {
    this.contentBounds = bounds

    // Reposition or hide active tab view (prevents WebContentsView from covering React modals/menus)
    if (this.activeTabId) {
      const tab = this.tabs.get(this.activeTabId)
      if (tab && tab.info.url) {
        if (bounds.width <= 0 || bounds.height <= 0) {
          tab.view.setVisible(false)
        } else {
          tab.view.setVisible(true)
          tab.view.setBounds(bounds)
        }
      }
    }

    // On first non-zero bounds update, initialize tabs
    if (!this.tabsInitialized && bounds.width > 0 && bounds.height > 0) {
      this.tabsInitialized = true
      this.initializeTabs()
    }
  }

  findInPage(tabId: string, text: string, options?: { forward?: boolean; findNext?: boolean }): void {
    const tab = this.tabs.get(tabId)
    if (!tab) return
    if (text) {
      tab.view.webContents.findInPage(text, options)
    } else {
      tab.view.webContents.stopFindInPage('clearSelection')
    }
  }

  stopFindInPage(tabId: string): void {
    const tab = this.tabs.get(tabId)
    if (tab) tab.view.webContents.stopFindInPage('clearSelection')
  }

  destroy(): void {
    for (const [, { view }] of this.tabs) {
      try {
        view.webContents.close()
      } catch {
        // Ignore errors during cleanup
      }
    }
    this.tabs.clear()
    this.tabOrder = []
    this.activeTabId = null
  }

  private initializeTabs(): void {
    const restoreSession = this.settingsStore.get('restoreSessionOnStartup')

    if (restoreSession && this.sessionManager) {
      const session = this.sessionManager.restore()
      if (session && session.tabs.length > 0) {
        for (const tabData of session.tabs) {
          if (tabData.url && tabData.url !== '') {
            this.createTab(tabData.url)
          }
        }
        return
      }
    }

    // Default: create a new empty tab
    this.createTab()
  }

  private resolveUrl(input: string): string {
    if (!input || input.trim() === '') return ''

    const trimmed = input.trim()

    // Already a full URL
    if (/^https?:\/\//i.test(trimmed)) return trimmed

    // Looks like a URL (has a dot, no spaces)
    if (/^[^\s]+\.[^\s]+$/.test(trimmed) && !trimmed.includes(' ')) {
      return `https://${trimmed}`
    }

    // Localhost
    if (/^localhost(:\d+)?/.test(trimmed)) {
      return `http://${trimmed}`
    }

    // Treat as search query
    const engine = this.settingsStore.get('searchEngine')
    const searchUrl = SEARCH_ENGINES[engine] || SEARCH_ENGINES.google
    return `${searchUrl}${encodeURIComponent(trimmed)}`
  }

  private notifyTabUpdated(info: TabInfo): void {
    try {
      this.mainWindow.webContents.send(IPC.TAB_UPDATED, { ...info })
    } catch {
      // Window might be closing
    }
  }

  private updateTabOrders(): void {
    this.tabOrder.forEach((id, idx) => {
      const tab = this.tabs.get(id)
      if (tab) {
        tab.info.order = idx
        this.notifyTabUpdated(tab.info)
      }
    })
  }
}
