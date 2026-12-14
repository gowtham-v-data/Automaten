import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC } from '@shared/types'
import type { OrbitAPI } from '@shared/types'

const api: OrbitAPI = {
  tabs: {
    create: (url?: string) => ipcRenderer.invoke(IPC.TAB_CREATE, url),
    close: (tabId: string) => ipcRenderer.invoke(IPC.TAB_CLOSE, tabId),
    activate: (tabId: string) => ipcRenderer.invoke(IPC.TAB_ACTIVATE, tabId),
    getAll: () => ipcRenderer.invoke(IPC.TAB_GET_ALL),
    navigate: (tabId: string, url: string) => ipcRenderer.invoke(IPC.TAB_NAVIGATE, tabId, url),
    goBack: (tabId: string) => ipcRenderer.invoke(IPC.TAB_GO_BACK, tabId),
    goForward: (tabId: string) => ipcRenderer.invoke(IPC.TAB_GO_FORWARD, tabId),
    reload: (tabId: string) => ipcRenderer.invoke(IPC.TAB_RELOAD, tabId),
    stop: (tabId: string) => ipcRenderer.invoke(IPC.TAB_STOP, tabId),
    pin: (tabId: string) => ipcRenderer.invoke(IPC.TAB_PIN, tabId),
    unpin: (tabId: string) => ipcRenderer.invoke(IPC.TAB_UNPIN, tabId),
    mute: (tabId: string) => ipcRenderer.invoke(IPC.TAB_MUTE, tabId),
    unmute: (tabId: string) => ipcRenderer.invoke(IPC.TAB_UNMUTE, tabId),
    move: (tabId: string, toIndex: number) => ipcRenderer.invoke(IPC.TAB_MOVE, tabId, toIndex),
    duplicate: (tabId: string) => ipcRenderer.invoke(IPC.TAB_DUPLICATE, tabId),
    setZoom: (tabId: string, level: number) => ipcRenderer.invoke(IPC.TAB_SET_ZOOM, tabId, level),
    getZoom: (tabId: string) => ipcRenderer.invoke(IPC.TAB_GET_ZOOM, tabId),
    onCreated: (callback) => {
      const handler = (_event: IpcRendererEvent, tab: Parameters<typeof callback>[0]) => callback(tab)
      ipcRenderer.on(IPC.TAB_CREATED, handler)
      return () => { ipcRenderer.removeListener(IPC.TAB_CREATED, handler) }
    },
    onClosed: (callback) => {
      const handler = (_event: IpcRendererEvent, tabId: string) => callback(tabId)
      ipcRenderer.on(IPC.TAB_CLOSED, handler)
      return () => { ipcRenderer.removeListener(IPC.TAB_CLOSED, handler) }
    },
    onUpdated: (callback) => {
      const handler = (_event: IpcRendererEvent, tab: Parameters<typeof callback>[0]) => callback(tab)
      ipcRenderer.on(IPC.TAB_UPDATED, handler)
      return () => { ipcRenderer.removeListener(IPC.TAB_UPDATED, handler) }
    },
    onActivated: (callback) => {
      const handler = (_event: IpcRendererEvent, tabId: string) => callback(tabId)
      ipcRenderer.on(IPC.TAB_ACTIVATED, handler)
      return () => { ipcRenderer.removeListener(IPC.TAB_ACTIVATED, handler) }
    }
  },

  tabGroups: {
    create: (name, color) => ipcRenderer.invoke(IPC.TAB_GROUP_CREATE, name, color),
    update: (groupId, data) => ipcRenderer.invoke(IPC.TAB_GROUP_UPDATE, groupId, data),
    delete: (groupId) => ipcRenderer.invoke(IPC.TAB_GROUP_DELETE, groupId),
    getAll: () => ipcRenderer.invoke(IPC.TAB_GROUP_GET_ALL),
    addTab: (groupId, tabId) => ipcRenderer.invoke(IPC.TAB_GROUP_ADD_TAB, groupId, tabId),
    removeTab: (groupId, tabId) => ipcRenderer.invoke(IPC.TAB_GROUP_REMOVE_TAB, groupId, tabId)
  },

  bookmarks: {
    getAll: () => ipcRenderer.invoke(IPC.BOOKMARK_GET_ALL),
    create: (bookmark) => ipcRenderer.invoke(IPC.BOOKMARK_CREATE, bookmark),
    update: (id, data) => ipcRenderer.invoke(IPC.BOOKMARK_UPDATE, id, data),
    delete: (id) => ipcRenderer.invoke(IPC.BOOKMARK_DELETE, id),
    getBarItems: () => ipcRenderer.invoke(IPC.BOOKMARK_GET_BAR),
    move: (id, parentId, order) => ipcRenderer.invoke(IPC.BOOKMARK_MOVE, id, parentId, order)
  },

  history: {
    search: (query, limit?) => ipcRenderer.invoke(IPC.HISTORY_SEARCH, query, limit),
    getRecent: (limit?) => ipcRenderer.invoke(IPC.HISTORY_GET_RECENT, limit),
    delete: (id) => ipcRenderer.invoke(IPC.HISTORY_DELETE, id),
    clear: () => ipcRenderer.invoke(IPC.HISTORY_CLEAR)
  },

  downloads: {
    getAll: () => ipcRenderer.invoke(IPC.DOWNLOAD_GET_ALL),
    pause: (id) => ipcRenderer.invoke(IPC.DOWNLOAD_PAUSE, id),
    resume: (id) => ipcRenderer.invoke(IPC.DOWNLOAD_RESUME, id),
    cancel: (id) => ipcRenderer.invoke(IPC.DOWNLOAD_CANCEL, id),
    openFile: (id) => ipcRenderer.invoke(IPC.DOWNLOAD_OPEN, id),
    showInFolder: (id) => ipcRenderer.invoke(IPC.DOWNLOAD_SHOW_IN_FOLDER, id),
    clear: () => ipcRenderer.invoke(IPC.DOWNLOAD_CLEAR),
    onStarted: (callback) => {
      const handler = (_event: IpcRendererEvent, download: Parameters<typeof callback>[0]) => callback(download)
      ipcRenderer.on(IPC.DOWNLOAD_STARTED, handler)
      return () => { ipcRenderer.removeListener(IPC.DOWNLOAD_STARTED, handler) }
    },
    onProgress: (callback) => {
      const handler = (_event: IpcRendererEvent, download: Parameters<typeof callback>[0]) => callback(download)
      ipcRenderer.on(IPC.DOWNLOAD_PROGRESS, handler)
      return () => { ipcRenderer.removeListener(IPC.DOWNLOAD_PROGRESS, handler) }
    },
    onCompleted: (callback) => {
      const handler = (_event: IpcRendererEvent, download: Parameters<typeof callback>[0]) => callback(download)
      ipcRenderer.on(IPC.DOWNLOAD_COMPLETED, handler)
      return () => { ipcRenderer.removeListener(IPC.DOWNLOAD_COMPLETED, handler) }
    }
  },

  settings: {
    get: (key) => ipcRenderer.invoke(IPC.SETTINGS_GET, key),
    set: (key, value) => ipcRenderer.invoke(IPC.SETTINGS_SET, key, value),
    getAll: () => ipcRenderer.invoke(IPC.SETTINGS_GET_ALL)
  },

  profiles: {
    getAll: () => ipcRenderer.invoke(IPC.PROFILE_GET_ALL),
    create: (profile) => ipcRenderer.invoke(IPC.PROFILE_CREATE, profile),
    switchTo: (profileId) => ipcRenderer.invoke(IPC.PROFILE_SWITCH, profileId),
    getCurrent: () => ipcRenderer.invoke(IPC.PROFILE_GET_CURRENT),
    delete: (profileId) => ipcRenderer.invoke(IPC.PROFILE_DELETE, profileId),
    update: (profileId, data) => ipcRenderer.invoke(IPC.PROFILE_UPDATE, profileId, data)
  },

  window: {
    minimize: () => ipcRenderer.send(IPC.WINDOW_MINIMIZE),
    maximize: () => ipcRenderer.send(IPC.WINDOW_MAXIMIZE),
    close: () => ipcRenderer.send(IPC.WINDOW_CLOSE),
    isMaximized: () => ipcRenderer.invoke(IPC.WINDOW_IS_MAXIMIZED),
    onMaximizedChanged: (callback) => {
      const handler = (_event: IpcRendererEvent, isMaximized: boolean) => callback(isMaximized)
      ipcRenderer.on(IPC.WINDOW_MAXIMIZED_CHANGED, handler)
      return () => { ipcRenderer.removeListener(IPC.WINDOW_MAXIMIZED_CHANGED, handler) }
    },
    onShortcut: (callback) => {
      const handler = (_event: IpcRendererEvent, action: string) => callback(action)
      ipcRenderer.on(IPC.WINDOW_SHORTCUT, handler)
      return () => { ipcRenderer.removeListener(IPC.WINDOW_SHORTCUT, handler) }
    },
    openDevTools: () => ipcRenderer.send(IPC.WINDOW_OPEN_DEVTOOLS),
    newWindow: () => ipcRenderer.invoke(IPC.WINDOW_NEW)
  },

  passwords: {
    getAll: () => ipcRenderer.invoke(IPC.PASSWORD_GET_ALL),
    getForUrl: (url: string) => ipcRenderer.invoke(IPC.PASSWORD_GET_FOR_URL, url),
    save: (origin: string, username: string, password: string) =>
      ipcRenderer.invoke(IPC.PASSWORD_SAVE, origin, username, password),
    delete: (id: string) => ipcRenderer.invoke(IPC.PASSWORD_DELETE, id),
  },

  extensions: {
    list: () => ipcRenderer.invoke(IPC.EXTENSION_LIST),
    loadUnpacked: (dirPath?: string) => ipcRenderer.invoke(IPC.EXTENSION_LOAD, dirPath),
    remove: (id: string) => ipcRenderer.invoke(IPC.EXTENSION_REMOVE, id),
  },

  importer: {
    detectBrowsers: () => ipcRenderer.invoke(IPC.IMPORT_DETECT_BROWSERS),
    importBookmarks: (filePath?: string, sourceName?: string) =>
      ipcRenderer.invoke(IPC.IMPORT_BROWSER_DATA, filePath, sourceName),
  },

  auth: {
    googleLogin: () => ipcRenderer.invoke(IPC.AUTH_GOOGLE_LOGIN),
  },

  sessions: {
    save: () => ipcRenderer.invoke(IPC.SESSION_SAVE),
    restore: () => ipcRenderer.invoke(IPC.SESSION_RESTORE),
    getAll: () => ipcRenderer.invoke(IPC.SESSION_GET_ALL)
  },

  contentBounds: {
    update: (bounds) => ipcRenderer.send(IPC.CONTENT_BOUNDS_UPDATE, bounds)
  },

  page: {
    getContext: () => ipcRenderer.invoke(IPC.PAGE_GET_CONTEXT),
    executeAction: (action) => ipcRenderer.invoke(IPC.PAGE_EXECUTE_ACTION, action),
    captureScreenshot: () => ipcRenderer.invoke(IPC.PAGE_CAPTURE_SCREENSHOT)
  },

  ai: {
    getBackendStatus: () => ipcRenderer.invoke(IPC.AI_BACKEND_STATUS),
    getBackendUrl: () => ipcRenderer.sendSync(IPC.AI_BACKEND_URL_SYNC) as string
  },

  files: {
    pickAndRead: () => ipcRenderer.invoke(IPC.FILE_PICK_AND_READ),
    saveFile: (defaultName, content) => ipcRenderer.invoke(IPC.FILE_SAVE, defaultName, content)
  }
}

contextBridge.exposeInMainWorld('orbit', api)
