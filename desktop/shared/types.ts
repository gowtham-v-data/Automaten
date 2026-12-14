// ============================================================
// Project Orbit - Shared Type Definitions & IPC Contract
// ============================================================

// === Data Types ===

export interface TabInfo {
  id: string
  url: string
  title: string
  favicon: string
  isLoading: boolean
  canGoBack: boolean
  canGoForward: boolean
  isActive: boolean
  isPinned: boolean
  isMuted: boolean
  isAudible: boolean
  groupId: string | null
  order: number
}

export interface TabGroupInfo {
  id: string
  name: string
  color: TabGroupColor
  isCollapsed: boolean
  tabIds: string[]
}

export type TabGroupColor =
  | 'grey' | 'blue' | 'red' | 'yellow' | 'green'
  | 'pink' | 'purple' | 'cyan' | 'orange'

export interface BookmarkNode {
  id: string
  title: string
  url: string | null
  parentId: string | null
  isFolder: boolean
  favicon: string | null
  order: number
  createdAt: number
  children?: BookmarkNode[]
}

export interface HistoryEntry {
  id: string
  url: string
  title: string
  favicon: string | null
  visitedAt: number
  visitCount: number
}

export interface DownloadItem {
  id: string
  url: string
  filename: string
  savePath: string
  totalBytes: number
  receivedBytes: number
  state: 'progressing' | 'completed' | 'cancelled' | 'interrupted'
  startedAt: number
  completedAt: number | null
  mimeType: string
  isPaused: boolean
}

export interface BrowserProfile {
  id: string
  name: string
  avatar: string
  isDefault: boolean
  isIncognito: boolean
  createdAt: number
}

export interface BrowserSettings {
  searchEngine: SearchEngine
  homepage: string
  newTabPage: 'blank' | 'homepage' | 'orbit'
  theme: 'light' | 'dark' | 'system'
  showBookmarksBar: boolean
  restoreSessionOnStartup: boolean
  defaultZoomLevel: number
}

export type SearchEngine = 'google' | 'bing' | 'duckduckgo' | 'yahoo'

export interface SessionData {
  id: string
  profileId: string
  tabs: { url: string; title: string; isPinned: boolean; groupId: string | null }[]
  activeTabId: string | null
  tabGroups: TabGroupInfo[]
  savedAt: number
}

export interface SavedPassword {
  id: string
  origin: string
  username: string
  password: string
  createdAt: number
  updatedAt: number
}

export interface ExtensionInfo {
  id: string
  name: string
  version: string
  path: string
  enabled: boolean
  installedAt: number
}

export interface DetectedBrowserSource {
  id: string
  name: string
  bookmarksPath: string
}

export interface BrowserImportResult {
  ok: boolean
  source: string
  bookmarksImported: number
  error?: string
}

export interface ContentBounds {
  x: number
  y: number
  width: number
  height: number
}

// === Search Engine URL Templates ===

export const SEARCH_ENGINES: Record<SearchEngine, string> = {
  google: 'https://www.google.com/search?q=',
  bing: 'https://www.bing.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  yahoo: 'https://search.yahoo.com/search?p=',
}

// === IPC Channel Constants ===

export const IPC = {
  // Tab management (renderer -> main, invoke/handle)
  TAB_CREATE: 'tab:create',
  TAB_CLOSE: 'tab:close',
  TAB_ACTIVATE: 'tab:activate',
  TAB_GET_ALL: 'tab:getAll',
  TAB_NAVIGATE: 'tab:navigate',
  TAB_GO_BACK: 'tab:goBack',
  TAB_GO_FORWARD: 'tab:goForward',
  TAB_RELOAD: 'tab:reload',
  TAB_STOP: 'tab:stop',
  TAB_PIN: 'tab:pin',
  TAB_UNPIN: 'tab:unpin',
  TAB_MUTE: 'tab:mute',
  TAB_UNMUTE: 'tab:unmute',
  TAB_MOVE: 'tab:move',
  TAB_DUPLICATE: 'tab:duplicate',
  TAB_SET_ZOOM: 'tab:setZoom',
  TAB_GET_ZOOM: 'tab:getZoom',

  // Tab events (main -> renderer, send/on)
  TAB_CREATED: 'tab:created',
  TAB_CLOSED: 'tab:closed',
  TAB_UPDATED: 'tab:updated',
  TAB_ACTIVATED: 'tab:activated',

  // Tab groups
  TAB_GROUP_CREATE: 'tabGroup:create',
  TAB_GROUP_UPDATE: 'tabGroup:update',
  TAB_GROUP_DELETE: 'tabGroup:delete',
  TAB_GROUP_GET_ALL: 'tabGroup:getAll',
  TAB_GROUP_ADD_TAB: 'tabGroup:addTab',
  TAB_GROUP_REMOVE_TAB: 'tabGroup:removeTab',

  // Content bounds (renderer -> main, send)
  CONTENT_BOUNDS_UPDATE: 'content:boundsUpdate',

  // Bookmarks
  BOOKMARK_GET_ALL: 'bookmark:getAll',
  BOOKMARK_CREATE: 'bookmark:create',
  BOOKMARK_UPDATE: 'bookmark:update',
  BOOKMARK_DELETE: 'bookmark:delete',
  BOOKMARK_GET_BAR: 'bookmark:getBar',
  BOOKMARK_MOVE: 'bookmark:move',

  // History
  HISTORY_SEARCH: 'history:search',
  HISTORY_GET_RECENT: 'history:getRecent',
  HISTORY_DELETE: 'history:delete',
  HISTORY_CLEAR: 'history:clear',
  HISTORY_ADD: 'history:add',

  // Downloads
  DOWNLOAD_GET_ALL: 'download:getAll',
  DOWNLOAD_PAUSE: 'download:pause',
  DOWNLOAD_RESUME: 'download:resume',
  DOWNLOAD_CANCEL: 'download:cancel',
  DOWNLOAD_OPEN: 'download:open',
  DOWNLOAD_SHOW_IN_FOLDER: 'download:showInFolder',
  DOWNLOAD_CLEAR: 'download:clear',
  DOWNLOAD_STARTED: 'download:started',
  DOWNLOAD_PROGRESS: 'download:progress',
  DOWNLOAD_COMPLETED: 'download:completed',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  SETTINGS_GET_ALL: 'settings:getAll',

  // Profiles
  PROFILE_GET_ALL: 'profile:getAll',
  PROFILE_CREATE: 'profile:create',
  PROFILE_SWITCH: 'profile:switch',
  PROFILE_GET_CURRENT: 'profile:getCurrent',
  PROFILE_DELETE: 'profile:delete',
  PROFILE_UPDATE: 'profile:update',

  // Window (renderer -> main, send)
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_IS_MAXIMIZED: 'window:isMaximized',
  WINDOW_MAXIMIZED_CHANGED: 'window:maximizedChanged',
  WINDOW_SHORTCUT: 'window:shortcut',
  WINDOW_OPEN_DEVTOOLS: 'window:openDevTools',
  WINDOW_NEW: 'window:new',

  // Passwords
  PASSWORD_GET_ALL: 'password:getAll',
  PASSWORD_SAVE: 'password:save',
  PASSWORD_DELETE: 'password:delete',
  PASSWORD_GET_FOR_URL: 'password:getForUrl',

  // Extensions
  EXTENSION_LIST: 'extension:list',
  EXTENSION_LOAD: 'extension:load',
  EXTENSION_REMOVE: 'extension:remove',

  // Browser Import
  IMPORT_DETECT_BROWSERS: 'import:detectBrowsers',
  IMPORT_BROWSER_DATA: 'import:browserData',

  // Auth
  AUTH_GOOGLE_LOGIN: 'auth:googleLogin',

  // Sessions
  SESSION_SAVE: 'session:save',
  SESSION_RESTORE: 'session:restore',
  SESSION_GET_ALL: 'session:getAll',

  // Find in page
  FIND_IN_PAGE: 'find:inPage',
  FIND_NEXT: 'find:next',
  FIND_STOP: 'find:stop',

  // Phase 2: Page understanding & browser automation bridge
  PAGE_GET_CONTEXT: 'page:getContext',
  PAGE_EXECUTE_ACTION: 'page:executeAction',
  PAGE_CAPTURE_SCREENSHOT: 'page:captureScreenshot',
  AI_BACKEND_STATUS: 'ai:backendStatus',
  AI_BACKEND_URL_SYNC: 'ai:backendUrlSync',

  // File communication bridge (user-selected dialog only)
  FILE_PICK_AND_READ: 'file:pickAndRead',
  FILE_SAVE: 'file:save',
} as const

// === Phase 2: AI Browser Assistant Types ===

export interface InteractiveElement {
  index: number
  tag: string
  type?: string
  text: string
  placeholder?: string
  ariaLabel?: string
  href?: string
  selector: string
}

export interface PageContext {
  url: string
  title: string
  metaDescription: string
  textContent: string
  interactiveElements: InteractiveElement[]
  capturedAt: number
}

export type BrowserActionType =
  | 'navigate'
  | 'click'
  | 'type'
  | 'select'
  | 'press_key'
  | 'scroll'
  | 'extract'
  | 'back'
  | 'new_tab'
  | 'wait'
  | 'done'

export interface BrowserAction {
  type: BrowserActionType
  selector?: string
  elementIndex?: number
  url?: string
  text?: string
  key?: string
  value?: string
  direction?: 'up' | 'down' | 'top' | 'bottom'
  submit?: boolean
  ms?: number
  reason?: string
  requiresApproval?: boolean
  summary?: string
}

export interface ActionResult {
  success: boolean
  message: string
  extractedData?: string
  pageContext?: PageContext
}

// === Preload API (exposed via contextBridge as window.orbit) ===

export interface OrbitAPI {
  tabs: {
    create(url?: string): Promise<TabInfo>
    close(tabId: string): Promise<void>
    activate(tabId: string): Promise<void>
    getAll(): Promise<TabInfo[]>
    navigate(tabId: string, url: string): Promise<void>
    goBack(tabId: string): Promise<void>
    goForward(tabId: string): Promise<void>
    reload(tabId: string): Promise<void>
    stop(tabId: string): Promise<void>
    pin(tabId: string): Promise<void>
    unpin(tabId: string): Promise<void>
    mute(tabId: string): Promise<void>
    unmute(tabId: string): Promise<void>
    move(tabId: string, toIndex: number): Promise<void>
    duplicate(tabId: string): Promise<TabInfo>
    setZoom(tabId: string, level: number): Promise<void>
    getZoom(tabId: string): Promise<number>
    onCreated(callback: (tab: TabInfo) => void): () => void
    onClosed(callback: (tabId: string) => void): () => void
    onUpdated(callback: (tab: TabInfo) => void): () => void
    onActivated(callback: (tabId: string) => void): () => void
  }
  tabGroups: {
    create(name: string, color: TabGroupColor): Promise<TabGroupInfo>
    update(groupId: string, data: Partial<Pick<TabGroupInfo, 'name' | 'color' | 'isCollapsed'>>): Promise<TabGroupInfo>
    delete(groupId: string): Promise<void>
    getAll(): Promise<TabGroupInfo[]>
    addTab(groupId: string, tabId: string): Promise<void>
    removeTab(groupId: string, tabId: string): Promise<void>
  }
  bookmarks: {
    getAll(): Promise<BookmarkNode[]>
    create(bookmark: { title: string; url?: string; parentId?: string; isFolder?: boolean }): Promise<BookmarkNode>
    update(id: string, data: Partial<Pick<BookmarkNode, 'title' | 'url'>>): Promise<BookmarkNode>
    delete(id: string): Promise<void>
    getBarItems(): Promise<BookmarkNode[]>
    move(id: string, parentId: string | null, order: number): Promise<void>
  }
  history: {
    search(query: string, limit?: number): Promise<HistoryEntry[]>
    getRecent(limit?: number): Promise<HistoryEntry[]>
    delete(id: string): Promise<void>
    clear(): Promise<void>
  }
  downloads: {
    getAll(): Promise<DownloadItem[]>
    pause(id: string): Promise<void>
    resume(id: string): Promise<void>
    cancel(id: string): Promise<void>
    openFile(id: string): Promise<void>
    showInFolder(id: string): Promise<void>
    clear(): Promise<void>
    onStarted(callback: (download: DownloadItem) => void): () => void
    onProgress(callback: (download: DownloadItem) => void): () => void
    onCompleted(callback: (download: DownloadItem) => void): () => void
  }
  settings: {
    get<K extends keyof BrowserSettings>(key: K): Promise<BrowserSettings[K]>
    set<K extends keyof BrowserSettings>(key: K, value: BrowserSettings[K]): Promise<void>
    getAll(): Promise<BrowserSettings>
  }
  profiles: {
    getAll(): Promise<BrowserProfile[]>
    create(profile: { name: string; avatar?: string }): Promise<BrowserProfile>
    switchTo(profileId: string): Promise<void>
    getCurrent(): Promise<BrowserProfile>
    delete(profileId: string): Promise<void>
    update(profileId: string, data: Partial<Pick<BrowserProfile, 'name' | 'avatar'>>): Promise<void>
  }
  window: {
    minimize(): void
    maximize(): void
    close(): void
    isMaximized(): Promise<boolean>
    onMaximizedChanged(callback: (isMaximized: boolean) => void): () => void
    onShortcut(callback: (action: string) => void): () => void
    openDevTools(): void
    newWindow(): Promise<{ ok: boolean }>
  }
  passwords: {
    getAll(): Promise<SavedPassword[]>
    getForUrl(url: string): Promise<SavedPassword[]>
    save(origin: string, username: string, password: string): Promise<SavedPassword>
    delete(id: string): Promise<{ ok: boolean }>
  }
  extensions: {
    list(): Promise<ExtensionInfo[]>
    loadUnpacked(dirPath?: string): Promise<ExtensionInfo | null>
    remove(id: string): Promise<{ ok: boolean }>
  }
  importer: {
    detectBrowsers(): Promise<DetectedBrowserSource[]>
    importBookmarks(filePath?: string, sourceName?: string): Promise<BrowserImportResult>
  }
  auth: {
    googleLogin(): Promise<{ ok: boolean; user?: { id: string; email: string; name: string; provider: string; avatar_url?: string }; token?: string; error?: string }>
  }
  sessions: {
    save(): Promise<void>
    restore(): Promise<SessionData | null>
    getAll(): Promise<SessionData[]>
  }
  contentBounds: {
    update(bounds: ContentBounds): void
  }
  page: {
    getContext(): Promise<PageContext | null>
    executeAction(action: BrowserAction): Promise<ActionResult>
    captureScreenshot(): Promise<string | null>
  }
  ai: {
    getBackendStatus(): Promise<{ running: boolean; url: string }>
    getBackendUrl(): string
  }
  files: {
    pickAndRead(): Promise<{ name: string; path: string; content: string; size: number } | null>
    saveFile(defaultName: string, content: string): Promise<{ saved: boolean; path?: string }>
  }
}
