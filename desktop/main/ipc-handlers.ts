import { BrowserWindow as ElectronBrowserWindow, dialog, ipcMain, type BrowserWindow } from 'electron'
import { readFile, stat, writeFile } from 'fs/promises'
import { basename } from 'path'
import { IPC } from '@shared/types'
import type { TabManager } from './tab-manager'
import type { BookmarkStore } from './bookmark-store'
import type { HistoryStore } from './history-store'
import type { DownloadManager } from './download-manager'
import type { ProfileManager } from './profile-manager'
import type { SessionManager } from './session-manager'
import type { SettingsStore } from './settings-store'
import type { BrowserBridge } from './browser-bridge'
import type { BackendManager } from './backend-manager'
import type { PasswordManager } from './password-manager'
import type { ExtensionManager } from './extension-manager'
import type { BrowserImporter } from './browser-importer'
import { createSecondaryWindow } from './window-manager'

interface HandlerDeps {
  mainWindow: BrowserWindow
  tabManager: TabManager
  bookmarkStore: BookmarkStore
  historyStore: HistoryStore
  downloadManager: DownloadManager
  profileManager: ProfileManager
  sessionManager: SessionManager
  settingsStore: SettingsStore
  browserBridge: BrowserBridge
  backendManager: BackendManager
  passwordManager: PasswordManager
  extensionManager: ExtensionManager
  browserImporter: BrowserImporter
}

export function registerIpcHandlers({
  mainWindow,
  tabManager,
  bookmarkStore,
  historyStore,
  downloadManager,
  profileManager,
  sessionManager,
  settingsStore,
  browserBridge,
  backendManager,
  passwordManager,
  extensionManager,
  browserImporter,
}: HandlerDeps): void {
  // === Tab Management (invoke/handle) ===
  ipcMain.handle(IPC.TAB_CREATE, (_e, url?: string) => tabManager.createTab(url))
  ipcMain.handle(IPC.TAB_CLOSE, (_e, tabId: string) => tabManager.closeTab(tabId))
  ipcMain.handle(IPC.TAB_ACTIVATE, (_e, tabId: string) => tabManager.activateTab(tabId))
  ipcMain.handle(IPC.TAB_GET_ALL, () => tabManager.getAllTabs())
  ipcMain.handle(IPC.TAB_NAVIGATE, (_e, tabId: string, url: string) => tabManager.navigateTab(tabId, url))
  ipcMain.handle(IPC.TAB_GO_BACK, (_e, tabId: string) => tabManager.goBack(tabId))
  ipcMain.handle(IPC.TAB_GO_FORWARD, (_e, tabId: string) => tabManager.goForward(tabId))
  ipcMain.handle(IPC.TAB_RELOAD, (_e, tabId: string) => tabManager.reload(tabId))
  ipcMain.handle(IPC.TAB_STOP, (_e, tabId: string) => tabManager.stop(tabId))
  ipcMain.handle(IPC.TAB_PIN, (_e, tabId: string) => tabManager.pinTab(tabId))
  ipcMain.handle(IPC.TAB_UNPIN, (_e, tabId: string) => tabManager.unpinTab(tabId))
  ipcMain.handle(IPC.TAB_MUTE, (_e, tabId: string) => tabManager.muteTab(tabId))
  ipcMain.handle(IPC.TAB_UNMUTE, (_e, tabId: string) => tabManager.unmuteTab(tabId))
  ipcMain.handle(IPC.TAB_MOVE, (_e, tabId: string, toIndex: number) => tabManager.moveTab(tabId, toIndex))
  ipcMain.handle(IPC.TAB_DUPLICATE, (_e, tabId: string) => tabManager.duplicateTab(tabId))
  ipcMain.handle(IPC.TAB_SET_ZOOM, (_e, tabId: string, level: number) => tabManager.setZoom(tabId, level))
  ipcMain.handle(IPC.TAB_GET_ZOOM, (_e, tabId: string) => tabManager.getZoom(tabId))

  // === Bookmarks ===
  ipcMain.handle(IPC.BOOKMARK_GET_ALL, () => bookmarkStore.getAll())
  ipcMain.handle(IPC.BOOKMARK_CREATE, (_e, data) => bookmarkStore.create(data))
  ipcMain.handle(IPC.BOOKMARK_UPDATE, (_e, id: string, data) => bookmarkStore.update(id, data))
  ipcMain.handle(IPC.BOOKMARK_DELETE, (_e, id: string) => bookmarkStore.delete(id))
  ipcMain.handle(IPC.BOOKMARK_GET_BAR, () => bookmarkStore.getBarItems())
  ipcMain.handle(IPC.BOOKMARK_MOVE, (_e, id: string, parentId: string | null, order: number) =>
    bookmarkStore.move(id, parentId, order)
  )

  // === History ===
  ipcMain.handle(IPC.HISTORY_SEARCH, (_e, query: string, limit?: number) =>
    historyStore.search(query, limit)
  )
  ipcMain.handle(IPC.HISTORY_GET_RECENT, (_e, limit?: number) => historyStore.getRecent(limit))
  ipcMain.handle(IPC.HISTORY_DELETE, (_e, id: string) => historyStore.delete(id))
  ipcMain.handle(IPC.HISTORY_CLEAR, () => historyStore.clear())

  // === Downloads ===
  ipcMain.handle(IPC.DOWNLOAD_GET_ALL, () => downloadManager.getAll())
  ipcMain.handle(IPC.DOWNLOAD_PAUSE, (_e, id: string) => downloadManager.pause(id))
  ipcMain.handle(IPC.DOWNLOAD_RESUME, (_e, id: string) => downloadManager.resume(id))
  ipcMain.handle(IPC.DOWNLOAD_CANCEL, (_e, id: string) => downloadManager.cancel(id))
  ipcMain.handle(IPC.DOWNLOAD_OPEN, (_e, id: string) => downloadManager.openFile(id))
  ipcMain.handle(IPC.DOWNLOAD_SHOW_IN_FOLDER, (_e, id: string) => downloadManager.showInFolder(id))
  ipcMain.handle(IPC.DOWNLOAD_CLEAR, () => downloadManager.clear())

  // === Settings ===
  ipcMain.handle(IPC.SETTINGS_GET, (_e, key: string) => settingsStore.get(key as keyof import('@shared/types').BrowserSettings))
  ipcMain.handle(IPC.SETTINGS_SET, (_e, key: string, value: unknown) =>
    settingsStore.set(key as keyof import('@shared/types').BrowserSettings, value as never)
  )
  ipcMain.handle(IPC.SETTINGS_GET_ALL, () => settingsStore.getAll())

  // === Profiles ===
  ipcMain.handle(IPC.PROFILE_GET_ALL, () => profileManager.getAll())
  ipcMain.handle(IPC.PROFILE_CREATE, (_e, data) => profileManager.create(data))
  ipcMain.handle(IPC.PROFILE_SWITCH, (_e, profileId: string) => profileManager.switchTo(profileId))
  ipcMain.handle(IPC.PROFILE_GET_CURRENT, () => profileManager.getCurrent())
  ipcMain.handle(IPC.PROFILE_DELETE, (_e, profileId: string) => profileManager.delete(profileId))
  ipcMain.handle(IPC.PROFILE_UPDATE, (_e, profileId: string, data) => profileManager.update(profileId, data))

  // === Sessions ===
  ipcMain.handle(IPC.SESSION_SAVE, () => sessionManager.save())
  ipcMain.handle(IPC.SESSION_RESTORE, () => sessionManager.restore())
  ipcMain.handle(IPC.SESSION_GET_ALL, () => sessionManager.getAll())

  // === Window (invoke) ===
  ipcMain.handle(IPC.WINDOW_IS_MAXIMIZED, () => mainWindow.isMaximized())

  // === Find in Page ===
  ipcMain.handle(IPC.FIND_IN_PAGE, (_e, tabId: string, text: string, options?) =>
    tabManager.findInPage(tabId, text, options)
  )
  ipcMain.handle(IPC.FIND_NEXT, (_e, tabId: string, forward: boolean) =>
    tabManager.findInPage(tabId, '', { forward, findNext: true })
  )
  ipcMain.handle(IPC.FIND_STOP, (_e, tabId: string) => tabManager.stopFindInPage(tabId))

  // === Phase 2: Page & AI Bridge ===
  ipcMain.handle(IPC.PAGE_GET_CONTEXT, () => browserBridge.getPageContext())
  ipcMain.handle(IPC.PAGE_EXECUTE_ACTION, (_e, action) => browserBridge.executeAction(action))
  ipcMain.handle(IPC.PAGE_CAPTURE_SCREENSHOT, () => browserBridge.captureScreenshot())
  ipcMain.handle(IPC.AI_BACKEND_STATUS, () => backendManager.getStatus())
  ipcMain.on(IPC.AI_BACKEND_URL_SYNC, (event) => {
    event.returnValue = backendManager.getUrl()
  })

  // === File Communication Bridge (native dialog) ===
  ipcMain.handle(IPC.FILE_PICK_AND_READ, async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: 'Documents & Code', extensions: ['txt', 'md', 'json', 'csv', 'py', 'ts', 'tsx', 'js', 'html', 'log'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    })
    if (res.canceled || res.filePaths.length === 0) return null
    const filePath = res.filePaths[0]
    const info = await stat(filePath)
    if (info.size > 1024 * 1024) {
      throw new Error('Selected file exceeds 1 MB limit.')
    }
    const content = await readFile(filePath, 'utf-8')
    return { name: basename(filePath), path: filePath, content, size: info.size }
  })

  ipcMain.handle(IPC.FILE_SAVE, async (_e, defaultName: string, content: string) => {
    const res = await dialog.showSaveDialog(mainWindow, {
      defaultPath: defaultName || 'orbit-output.txt'
    })
    if (res.canceled || !res.filePath) return { saved: false }
    await writeFile(res.filePath, content, 'utf-8')
    return { saved: true, path: res.filePath }
  })

  // === One-way messages (send/on) ===
  ipcMain.on(IPC.CONTENT_BOUNDS_UPDATE, (_e, bounds) => tabManager.updateContentBounds(bounds))
  ipcMain.on(IPC.WINDOW_MINIMIZE, () => mainWindow.minimize())
  ipcMain.on(IPC.WINDOW_MAXIMIZE, () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow.maximize()
    }
  })
  ipcMain.on(IPC.WINDOW_CLOSE, () => mainWindow.close())
  ipcMain.on(IPC.WINDOW_OPEN_DEVTOOLS, () => mainWindow.webContents.openDevTools())
  ipcMain.handle(IPC.WINDOW_NEW, () => {
    createSecondaryWindow()
    return { ok: true }
  })

  // === Saved Passwords ===
  ipcMain.handle(IPC.PASSWORD_GET_ALL, () => passwordManager.getAll())
  ipcMain.handle(IPC.PASSWORD_GET_FOR_URL, (_e, url: string) => passwordManager.getForUrl(url))
  ipcMain.handle(IPC.PASSWORD_SAVE, (_e, origin: string, username: string, password: string) =>
    passwordManager.save(origin, username, password)
  )
  ipcMain.handle(IPC.PASSWORD_DELETE, (_e, id: string) => {
    passwordManager.delete(id)
    return { ok: true }
  })

  // === Extensions ===
  ipcMain.handle(IPC.EXTENSION_LIST, () => extensionManager.getAll())
  ipcMain.handle(IPC.EXTENSION_LOAD, async (_e, dirPath?: string) => {
    let targetDir = dirPath
    if (!targetDir) {
      const res = await dialog.showOpenDialog(mainWindow, {
        title: 'Select Unpacked Chrome/Electron Extension Folder',
        properties: ['openDirectory'],
      })
      if (res.canceled || res.filePaths.length === 0) return null
      targetDir = res.filePaths[0]
    }
    return extensionManager.loadUnpacked(targetDir)
  })
  ipcMain.handle(IPC.EXTENSION_REMOVE, async (_e, id: string) => {
    await extensionManager.remove(id)
    return { ok: true }
  })

  // === Import from Other Browsers ===
  ipcMain.handle(IPC.IMPORT_DETECT_BROWSERS, () => browserImporter.detectInstalledBrowsers())
  ipcMain.handle(IPC.IMPORT_BROWSER_DATA, async (_e, filePath?: string, sourceName?: string) => {
    let targetFile = filePath
    let source = sourceName || 'External Browser'
    if (!targetFile) {
      const res = await dialog.showOpenDialog(mainWindow, {
        title: 'Select Browser Bookmarks File (Chrome/Edge JSON or HTML)',
        properties: ['openFile'],
        filters: [
          { name: 'Bookmarks Files', extensions: ['html', 'htm', 'json', '*'] },
        ],
      })
      if (res.canceled || res.filePaths.length === 0) {
        return { ok: false, source, bookmarksImported: 0, error: 'Cancelled' }
      }
      targetFile = res.filePaths[0]
      source = basename(targetFile)
    }
    return browserImporter.importFromFile(targetFile, source)
  })

  // === Desktop Google OAuth (Direct accounts.google.com Flow) ===
  ipcMain.handle(IPC.AUTH_GOOGLE_LOGIN, async () => {
    const GOOGLE_CLIENT_ID =
      process.env.VITE_GOOGLE_CLIENT_ID ||
      '645488293921-0biqtq3eib5ov27lo8s1o2lbb1299nbi.apps.googleusercontent.com'
    const REDIRECT_URI = 'https://automaten-browser.web.app'

    const exchangeAccessToken = async (accessToken: string) => {
      const endpoints = [
        'http://127.0.0.1:8000/api/v1/auth/google',
        'https://clover-37ii.onrender.com/api/v1/auth/google',
      ]
      let lastErr = 'Google authentication failed.'
      for (const url of endpoints) {
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ access_token: accessToken }),
          })
          const data = (await res.json()) as { user?: unknown; token?: string; detail?: string }
          if (res.ok && data?.user && data?.token) {
            return { ok: true, user: data.user, token: data.token }
          }
          if (data?.detail) lastErr = data.detail
        } catch (e) {
          lastErr = e instanceof Error ? e.message : String(e)
        }
      }
      return { ok: false, error: lastErr }
    }

    return new Promise((resolve) => {
      let settled = false
      const authWin = new ElectronBrowserWindow({
        width: 480,
        height: 640,
        parent: mainWindow,
        modal: true,
        title: 'Sign in with Google - Automaten',
        autoHideMenuBar: true,
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
        },
      })

      const tryExtract = async (urlStr: string) => {
        if (settled) return
        if (urlStr.startsWith(REDIRECT_URI) && urlStr.includes('access_token=')) {
          const hash = urlStr.split('#')[1] || ''
          const params = new URLSearchParams(hash)
          const accessToken = params.get('access_token')
          if (accessToken) {
            settled = true
            authWin.close()
            const result = await exchangeAccessToken(accessToken)
            resolve(result)
            return
          }
        }
        if (urlStr.startsWith(REDIRECT_URI) && urlStr.includes('error=')) {
          const queryOrHash = urlStr.split('#')[1] || urlStr.split('?')[1] || ''
          const err = new URLSearchParams(queryOrHash).get('error') || 'Google sign-in failed.'
          settled = true
          authWin.close()
          resolve({ ok: false, error: err })
        }
      }

      authWin.webContents.on('will-redirect', (_e, url) => void tryExtract(url))
      authWin.webContents.on('did-navigate-in-page', (_e, url) => void tryExtract(url))
      authWin.webContents.on('did-navigate', (_e, url) => void tryExtract(url))
      authWin.on('closed', () => {
        if (!settled) {
          settled = true
          resolve({ ok: false, error: 'Sign-in window closed.' })
        }
      })

      const googleAuthUrl =
        'https://accounts.google.com/o/oauth2/v2/auth?' +
        new URLSearchParams({
          client_id: GOOGLE_CLIENT_ID,
          redirect_uri: REDIRECT_URI,
          response_type: 'token',
          scope: 'openid email profile',
          prompt: 'select_account',
        }).toString()

      authWin.loadURL(googleAuthUrl).catch((err) => {
        if (!settled) {
          settled = true
          resolve({ ok: false, error: err instanceof Error ? err.message : String(err) })
          authWin.close()
        }
      })
    })
  })
}
