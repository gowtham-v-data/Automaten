import { app, BrowserWindow, Menu } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { createMainWindow } from './window-manager'
import { initDatabase, getDb } from './database'
import { TabManager } from './tab-manager'
import { BookmarkStore } from './bookmark-store'
import { HistoryStore } from './history-store'
import { DownloadManager } from './download-manager'
import { ProfileManager } from './profile-manager'
import { SessionManager } from './session-manager'
import { SettingsStore } from './settings-store'
import { BrowserBridge } from './browser-bridge'
import { BackendManager } from './backend-manager'
import { PasswordManager } from './password-manager'
import { ExtensionManager } from './extension-manager'
import { BrowserImporter } from './browser-importer'
import { registerIpcHandlers } from './ipc-handlers'

// Disable hardware acceleration to prevent invisible/blank window on some Windows GPUs
app.disableHardwareAcceleration()

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
}

let mainWindow: BrowserWindow | null = null
let tabManager: TabManager | null = null
let sessionManager: SessionManager | null = null
let backendManager: BackendManager | null = null

app.whenReady().then(async () => {
  // Set app user model ID for Windows
  electronApp.setAppUserModelId('com.project-orbit.browser')

  // Register Edit menu so native Copy/Cut/Paste/SelectAll shortcuts work across frameless window & WebContentsViews
  const appMenu = Menu.buildFromTemplate([
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
  ])
  Menu.setApplicationMenu(appMenu)

  // Enable dev tools shortcuts in development
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Initialize database
  initDatabase()
  const db = getDb()

  // Start or attach to AI backend before creating main window so renderer gets exact backend URL
  backendManager = new BackendManager()
  await backendManager.start().catch((err) => {
    console.error('Failed to start AI backend:', err)
  })

  // Create main window
  mainWindow = createMainWindow()

  // Create service instances
  const settingsStore = new SettingsStore(db)
  const historyStore = new HistoryStore(db)
  const bookmarkStore = new BookmarkStore(db)
  const profileManager = new ProfileManager(db)

  tabManager = new TabManager(mainWindow, historyStore, settingsStore)
  const downloadManager = new DownloadManager(mainWindow, db)
  sessionManager = new SessionManager(db, tabManager)
  const browserBridge = new BrowserBridge(tabManager)
  const passwordManager = new PasswordManager()
  const extensionManager = new ExtensionManager()
  const browserImporter = new BrowserImporter(bookmarkStore)
  extensionManager.loadStartupExtensions().catch((err) => {
    console.error('Failed to load startup extensions:', err)
  })

  // Connect session manager and profile manager to tab manager
  tabManager.setSessionManager(sessionManager)
  tabManager.setProfileManager(profileManager)

  // Register IPC handlers
  registerIpcHandlers({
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
  })

  // Set up download handling
  downloadManager.setup(mainWindow.webContents.session)

  // Handle window close
  mainWindow.on('closed', () => {
    mainWindow = null
  })
}).catch((err) => {
  console.error('Failed to start Project Orbit:', err)
})

// Save session before quitting
app.on('before-quit', () => {
  if (sessionManager) {
    try {
      sessionManager.save()
    } catch (err) {
      console.error('Failed to save session on quit:', err)
    }
  }
  if (tabManager) {
    tabManager.destroy()
  }
  if (backendManager) {
    backendManager.stop()
  }
})

// Quit when all windows are closed (except macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// macOS: recreate window when dock icon is clicked
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    // Re-initialize would be needed here for macOS
    // For now, just quit since we're focused on Windows
  }
})

// Handle second instance (focus existing window)
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})
