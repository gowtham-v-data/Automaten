import { BrowserWindow, Menu } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { IPC } from '@shared/types'

export function createMainWindow(): BrowserWindow {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    center: true,
    title: 'Automaten',
    icon: join(__dirname, '../../build/icon.png'),
    frame: false,
    show: true,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.webContents.on('console-message', (_e, level, message) => {
    if (level >= 2) {
      console.error(`[Renderer] ${message}`)
    }
  })

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Orbit] Renderer finished loading', {
      visible: mainWindow.isVisible(),
      minimized: mainWindow.isMinimized(),
      bounds: mainWindow.getBounds()
    })
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.moveTop()
    mainWindow.focus()
  })

  // Grant microphone & clipboard permissions for Voice Control and Copy/Paste
  mainWindow.webContents.session.setPermissionRequestHandler((_wc, permission, callback) => {
    if (permission === 'media' || permission === 'clipboard-read' || permission === 'clipboard-sanitized-write') {
      callback(true)
      return
    }
    callback(false)
  })
  mainWindow.webContents.session.setPermissionCheckHandler((_wc, permission) => {
    return permission === 'media' || permission === 'clipboard-read' || permission === 'clipboard-sanitized-write'
  })

  // Native right-click context menu (Cut, Copy, Paste, Select All) in main UI
  mainWindow.webContents.on('context-menu', (_e, params) => {
    if (!params.isEditable && !params.selectionText) return
    const items: Electron.MenuItemConstructorOptions[] = []
    if (params.isEditable) {
      items.push({ role: 'undo', enabled: params.editFlags.canUndo })
      items.push({ role: 'redo', enabled: params.editFlags.canRedo })
      items.push({ type: 'separator' })
      items.push({ role: 'cut', enabled: params.editFlags.canCut })
    }
    items.push({ role: 'copy', enabled: params.editFlags.canCopy || !!params.selectionText })
    if (params.isEditable) {
      items.push({ role: 'paste', enabled: params.editFlags.canPaste })
    }
    items.push({ type: 'separator' })
    items.push({ role: 'selectAll', enabled: params.editFlags.canSelectAll })
    Menu.buildFromTemplate(items).popup({ window: mainWindow })
  })

  // Load the React renderer
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']).catch((err) => {
      console.error('Failed to load renderer URL:', err)
    })
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html')).catch((err) => {
      console.error('Failed to load renderer file:', err)
    })
  }

  mainWindow.webContents.on('did-fail-load', (_e, code, desc) => {
    console.error('Renderer failed to load:', code, desc)
  })

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
    mainWindow.focus()
  })

  // Notify renderer of maximize state changes
  mainWindow.on('maximize', () => {
    mainWindow.webContents.send(IPC.WINDOW_MAXIMIZED_CHANGED, true)
  })

  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send(IPC.WINDOW_MAXIMIZED_CHANGED, false)
  })

  return mainWindow
}

export function createSecondaryWindow(): BrowserWindow {
  return createMainWindow()
}
