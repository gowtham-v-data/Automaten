import type {
  BookmarkNode,
  BrowserProfile,
  BrowserSettings,
  HistoryEntry,
  OrbitAPI,
  SavedPassword,
  TabGroupInfo,
  TabInfo,
} from '@shared/types'
import { SEARCH_ENGINES } from '@shared/types'
import { BACKEND_ORIGIN } from './api'

const LS_PREFIX = 'clover_web_'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, val: T): void {
  try {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(val))
  } catch {
    // ignore quota errors
  }
}

function resolveInputUrl(input: string, settings: BrowserSettings): string {
  const trimmed = input.trim()
  if (!trimmed || trimmed === 'orbit://newtab') return 'orbit://newtab'
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^[\w-]+(\.[\w-]+)+/.test(trimmed) && !trimmed.includes(' ')) {
    return `https://${trimmed}`
  }
  const tpl = SEARCH_ENGINES[settings.searchEngine] || SEARCH_ENGINES.google
  return tpl + encodeURIComponent(trimmed)
}

export function isWebFallbackMode(): boolean {
  return typeof window !== 'undefined' && Boolean((window as unknown as { __CLOVER_WEB_MODE__?: boolean }).__CLOVER_WEB_MODE__)
}

export function ensureOrbitWebBridge(): void {
  if (typeof window === 'undefined' || typeof window.orbit !== 'undefined') return
  ;(window as unknown as { __CLOVER_WEB_MODE__?: boolean }).__CLOVER_WEB_MODE__ = true

  const defaultSettings: BrowserSettings = {
    searchEngine: 'google',
    homepage: 'about:blank',
    newTabPage: 'orbit',
    theme: 'dark',
    showBookmarksBar: true,
    restoreSessionOnStartup: true,
    defaultZoomLevel: 100,
  }

  let tabs: TabInfo[] = readJson<TabInfo[]>('tabs', [])
  if (tabs.length === 0) {
    tabs = [
      {
        id: 'web-tab-1',
        url: 'orbit://newtab',
        title: 'New Tab',
        favicon: '',
        isLoading: false,
        canGoBack: false,
        canGoForward: false,
        isActive: true,
        isPinned: false,
        isMuted: false,
        isAudible: false,
        groupId: null,
        order: 0,
      },
    ]
    writeJson('tabs', tabs)
  }
  let tabGroups: TabGroupInfo[] = []
  let activeTabId = tabs.find((t) => t.isActive)?.id || tabs[0]?.id || null

  const createdListeners = new Set<(t: TabInfo) => void>()
  const closedListeners = new Set<(id: string) => void>()
  const updatedListeners = new Set<(t: TabInfo) => void>()
  const activatedListeners = new Set<(id: string) => void>()

  const saveTabs = () => writeJson('tabs', tabs)

  const api: OrbitAPI = {
    tabs: {
      create: async (url?: string) => {
        const settings = readJson<BrowserSettings>('settings', defaultSettings)
        const resolved = url ? resolveInputUrl(url, settings) : 'orbit://newtab'
        const newTab: TabInfo = {
          id: crypto.randomUUID(),
          url: resolved,
          title: resolved === 'orbit://newtab' ? 'New Tab' : resolved,
          favicon: '',
          isLoading: false,
          canGoBack: false,
          canGoForward: false,
          isActive: true,
          isPinned: false,
          isMuted: false,
          isAudible: false,
          groupId: null,
          order: tabs.length,
        }
        tabs = tabs.map((t) => ({ ...t, isActive: false })).concat(newTab)
        activeTabId = newTab.id
        saveTabs()
        createdListeners.forEach((cb) => cb(newTab))
        activatedListeners.forEach((cb) => cb(newTab.id))
        return newTab
      },
      close: async (tabId: string) => {
        tabs = tabs.filter((t) => t.id !== tabId).map((t, i) => ({ ...t, order: i }))
        if (tabs.length === 0) {
          closedListeners.forEach((cb) => cb(tabId))
          await api.tabs.create('orbit://newtab')
          return
        }
        if (activeTabId === tabId) {
          activeTabId = tabs[tabs.length - 1]?.id || null
          if (activeTabId) {
            tabs = tabs.map((t) => ({ ...t, isActive: t.id === activeTabId }))
          }
        }
        saveTabs()
        closedListeners.forEach((cb) => cb(tabId))
        if (activeTabId) activatedListeners.forEach((cb) => cb(activeTabId!))
      },
      activate: async (tabId: string) => {
        activeTabId = tabId
        tabs = tabs.map((t) => ({ ...t, isActive: t.id === tabId }))
        saveTabs()
        activatedListeners.forEach((cb) => cb(tabId))
      },
      getAll: async () => tabs,
      navigate: async (tabId: string, url: string) => {
        const settings = readJson<BrowserSettings>('settings', defaultSettings)
        const resolved = resolveInputUrl(url, settings)
        tabs = tabs.map((t) =>
          t.id === tabId
            ? { ...t, url: resolved, title: resolved === 'orbit://newtab' ? 'New Tab' : resolved }
            : t
        )
        saveTabs()
        const updated = tabs.find((t) => t.id === tabId)
        if (updated) {
          updatedListeners.forEach((cb) => cb(updated))
          if (resolved !== 'orbit://newtab') {
            const hist = readJson<HistoryEntry[]>('history', [])
            hist.unshift({
              id: crypto.randomUUID(),
              url: resolved,
              title: updated.title,
              favicon: null,
              visitedAt: Date.now(),
              visitCount: 1,
            })
            writeJson('history', hist.slice(0, 200))
          }
        }
      },
      goBack: async () => {},
      goForward: async () => {},
      reload: async () => {},
      stop: async () => {},
      pin: async (tabId: string) => {
        tabs = tabs.map((t) => (t.id === tabId ? { ...t, isPinned: true } : t))
        saveTabs()
        const u = tabs.find((t) => t.id === tabId)
        if (u) updatedListeners.forEach((cb) => cb(u))
      },
      unpin: async (tabId: string) => {
        tabs = tabs.map((t) => (t.id === tabId ? { ...t, isPinned: false } : t))
        saveTabs()
        const u = tabs.find((t) => t.id === tabId)
        if (u) updatedListeners.forEach((cb) => cb(u))
      },
      mute: async () => {},
      unmute: async () => {},
      move: async () => {},
      duplicate: async (tabId: string) => {
        const orig = tabs.find((t) => t.id === tabId)
        return api.tabs.create(orig?.url)
      },
      setZoom: async () => {},
      getZoom: async () => 100,
      onCreated: (cb) => {
        createdListeners.add(cb)
        return () => createdListeners.delete(cb)
      },
      onClosed: (cb) => {
        closedListeners.add(cb)
        return () => closedListeners.delete(cb)
      },
      onUpdated: (cb) => {
        updatedListeners.add(cb)
        return () => updatedListeners.delete(cb)
      },
      onActivated: (cb) => {
        activatedListeners.add(cb)
        return () => activatedListeners.delete(cb)
      },
    },
    tabGroups: {
      create: async (name, color) => {
        const g: TabGroupInfo = { id: crypto.randomUUID(), name, color, isCollapsed: false, tabIds: [] }
        tabGroups.push(g)
        return g
      },
      update: async (groupId, data) => {
        tabGroups = tabGroups.map((g) => (g.id === groupId ? { ...g, ...data } : g))
        return tabGroups.find((g) => g.id === groupId)!
      },
      delete: async (groupId) => {
        tabGroups = tabGroups.filter((g) => g.id !== groupId)
      },
      getAll: async () => tabGroups,
      addTab: async () => {},
      removeTab: async () => {},
    },
    bookmarks: {
      getAll: async () => readJson<BookmarkNode[]>('bookmarks', []),
      create: async (b) => {
        const list = readJson<BookmarkNode[]>('bookmarks', [])
        const item: BookmarkNode = {
          id: crypto.randomUUID(),
          title: b.title,
          url: b.url || null,
          parentId: b.parentId || null,
          isFolder: Boolean(b.isFolder),
          favicon: null,
          order: list.length,
          createdAt: Date.now(),
        }
        list.push(item)
        writeJson('bookmarks', list)
        return item
      },
      update: async (id, data) => {
        const list = readJson<BookmarkNode[]>('bookmarks', []).map((b) => (b.id === id ? { ...b, ...data } : b))
        writeJson('bookmarks', list)
        return list.find((b) => b.id === id)!
      },
      delete: async (id) => {
        writeJson(
          'bookmarks',
          readJson<BookmarkNode[]>('bookmarks', []).filter((b) => b.id !== id)
        )
      },
      getBarItems: async () => readJson<BookmarkNode[]>('bookmarks', []).filter((b) => !b.isFolder).slice(0, 12),
      move: async () => {},
    },
    history: {
      search: async (q, limit = 100) =>
        readJson<HistoryEntry[]>('history', [])
          .filter((h) => h.title.toLowerCase().includes(q.toLowerCase()) || h.url.toLowerCase().includes(q.toLowerCase()))
          .slice(0, limit),
      getRecent: async (limit = 100) => readJson<HistoryEntry[]>('history', []).slice(0, limit),
      delete: async (id) => {
        writeJson(
          'history',
          readJson<HistoryEntry[]>('history', []).filter((h) => h.id !== id)
        )
      },
      clear: async () => writeJson('history', []),
    },
    downloads: {
      getAll: async () => [],
      pause: async () => {},
      resume: async () => {},
      cancel: async () => {},
      openFile: async () => {},
      showInFolder: async () => {},
      clear: async () => {},
      onStarted: () => () => {},
      onProgress: () => () => {},
      onCompleted: () => () => {},
    },
    settings: {
      get: async (key) => readJson<BrowserSettings>('settings', defaultSettings)[key],
      set: async (key, value) => {
        const cur = readJson<BrowserSettings>('settings', defaultSettings)
        cur[key] = value
        writeJson('settings', cur)
      },
      getAll: async () => readJson<BrowserSettings>('settings', defaultSettings),
    },
    profiles: {
      getAll: async () =>
        readJson<BrowserProfile[]>('profiles', [
          { id: 'default', name: 'Default', avatar: 'A', isDefault: true, isIncognito: false, createdAt: Date.now() },
        ]),
      create: async (p) => {
        const list = await api.profiles.getAll()
        const created: BrowserProfile = {
          id: crypto.randomUUID(),
          name: p.name,
          avatar: p.avatar || '👤',
          isDefault: false,
          isIncognito: false,
          createdAt: Date.now(),
        }
        list.push(created)
        writeJson('profiles', list)
        return created
      },
      switchTo: async (id) => writeJson('current_profile', id),
      getCurrent: async () => {
        const list = await api.profiles.getAll()
        const curId = readJson<string>('current_profile', 'default')
        return list.find((p) => p.id === curId) || list[0]
      },
      delete: async (id) => {
        const list = (await api.profiles.getAll()).filter((p) => p.id !== id)
        writeJson('profiles', list)
      },
      update: async () => {},
    },
    window: {
      minimize: () => {},
      maximize: () => {},
      close: () => {},
      isMaximized: async () => false,
      onMaximizedChanged: () => () => {},
      onShortcut: () => () => {},
      openDevTools: () => {},
      newWindow: async () => {
        window.open(window.location.href, '_blank')
        return { ok: true }
      },
    },
    passwords: {
      getAll: async () => readJson<SavedPassword[]>('passwords', []),
      getForUrl: async (url) => readJson<SavedPassword[]>('passwords', []).filter((p) => url.includes(p.origin)),
      save: async (origin, username, password) => {
        const list = readJson<SavedPassword[]>('passwords', [])
        const item: SavedPassword = {
          id: crypto.randomUUID(),
          origin,
          username,
          password,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
        list.unshift(item)
        writeJson('passwords', list)
        return item
      },
      delete: async (id) => {
        writeJson(
          'passwords',
          readJson<SavedPassword[]>('passwords', []).filter((p) => p.id !== id)
        )
        return { ok: true }
      },
    },
    extensions: {
      list: async () => [],
      loadUnpacked: async () => null,
      remove: async () => ({ ok: true }),
    },
    importer: {
      detectBrowsers: async () => [],
      importBookmarks: async () => ({ ok: false, source: 'Web', bookmarksImported: 0, error: 'Use Desktop app for local browser import' }),
    },
    auth: {
      googleLogin: async () => ({ ok: false, error: 'Use Google Sign-In button directly on Web' }),
    },
    sessions: {
      save: async () => {},
      restore: async () => null,
      getAll: async () => [],
    },
    contentBounds: {
      update: () => {},
    },
    page: {
      getContext: async () => {
        const active = tabs.find((t) => t.id === activeTabId)
        if (!active || active.url === 'orbit://newtab') return null
        const cached = (window as unknown as {
          __CLOVER_WEB_PAGE_CONTEXT__?: ReturnType<OrbitAPI['page']['getContext']> extends Promise<infer R> ? R : never
        }).__CLOVER_WEB_PAGE_CONTEXT__
        if (cached && cached.url === active.url && cached.textContent) {
          return cached
        }
        try {
          const res = await fetch(`${BACKEND_ORIGIN}/api/v1/web/fetch?url=${encodeURIComponent(active.url)}`)
          if (res.ok) {
            const json = await res.json()
            const ctx = {
              url: json.final_url || active.url,
              title: json.title || active.title,
              metaDescription: json.meta_description || '',
              textContent: json.text_content || '',
              interactiveElements: (json.links || []).slice(0, 25).map((l: { title: string; url: string }, idx: number) => ({
                index: idx + 1,
                tag: 'a',
                text: l.title,
                href: l.url,
                selector: `a[href="${l.url}"]`,
              })),
              capturedAt: Date.now(),
            }
            ;(window as unknown as { __CLOVER_WEB_PAGE_CONTEXT__?: unknown }).__CLOVER_WEB_PAGE_CONTEXT__ = ctx
            return ctx
          }
        } catch {
          // fallback below
        }
        if (cached) return cached
        return {
          url: active.url,
          title: active.title,
          metaDescription: '',
          textContent: `Active URL in Automaten Web: ${active.url}`,
          interactiveElements: [],
          capturedAt: Date.now(),
        }
      },
      executeAction: async (action) => {
        if (action.type === 'navigate' && action.url && activeTabId) {
          await api.tabs.navigate(activeTabId, action.url)
          const pageContext = await api.page.getContext()
          return { success: true, message: `Navigated to ${pageContext?.url || action.url}`, pageContext: pageContext || undefined }
        }
        if (action.type === 'new_tab' && action.url) {
          await api.tabs.create(action.url)
          const pageContext = await api.page.getContext()
          return { success: true, message: `Opened ${action.url} in new tab`, pageContext: pageContext || undefined }
        }
        if (action.type === 'click' && action.elementIndex != null && activeTabId) {
          const ctx = await api.page.getContext()
          const target = ctx?.interactiveElements?.find((el) => el.index === action.elementIndex)
          if (target?.href) {
            await api.tabs.navigate(activeTabId, target.href)
            const nextCtx = await api.page.getContext()
            return { success: true, message: `Opened link: ${target.text || target.href}`, pageContext: nextCtx || undefined }
          }
          return { success: false, message: 'Interactive click on non-link elements requires Automaten Desktop (Electron).' }
        }
        if (action.type === 'extract') {
          const pageContext = await api.page.getContext()
          return { success: true, message: `Extracted ${pageContext?.textContent?.length || 0} chars from page`, pageContext: pageContext || undefined }
        }
        if (action.type === 'wait') {
          await new Promise((r) => setTimeout(r, Math.min(action.ms || 1000, 3000)))
          const pageContext = await api.page.getContext()
          return { success: true, message: 'Waited', pageContext: pageContext || undefined }
        }
        if (action.type === 'done') {
          return { success: true, message: action.summary || 'Task completed' }
        }
        return { success: false, message: 'Full DOM interaction (typing/forms) requires Automaten Desktop (Electron).' }
      },
      captureScreenshot: async () => null,
    },
    ai: {
      getBackendUrl: () => 'https://clover-37ii.onrender.com',
      getBackendStatus: async () => {
        try {
          const res = await fetch(`${BACKEND_ORIGIN}/health`)
          return { running: res.ok, url: BACKEND_ORIGIN }
        } catch {
          return { running: false, url: BACKEND_ORIGIN }
        }
      },
    },
    files: {
      pickAndRead: async () =>
        new Promise((resolve) => {
          const input = document.createElement('input')
          input.type = 'file'
          input.onchange = async () => {
            const f = input.files?.[0]
            if (!f) return resolve(null)
            const content = await f.text()
            resolve({ name: f.name, path: f.name, content, size: f.size })
          }
          input.click()
        }),
      saveFile: async (defaultName, content) => {
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = defaultName || 'clover-output.txt'
        a.click()
        URL.revokeObjectURL(url)
        return { saved: true, path: defaultName }
      },
    },
  }

  ;(window as unknown as { orbit: OrbitAPI }).orbit = api
}
