import { shell, type BrowserWindow, type Session } from 'electron'
import type Database from 'better-sqlite3'
import type { DownloadItem as OrbitDownloadItem } from '@shared/types'
import { IPC } from '@shared/types'

export class DownloadManager {
  private mainWindow: BrowserWindow
  private db: Database.Database
  private activeDownloads: Map<string, Electron.DownloadItem> = new Map()

  constructor(mainWindow: BrowserWindow, db: Database.Database) {
    this.mainWindow = mainWindow
    this.db = db
  }

  setup(session: Session): void {
    session.on('will-download', (_event, item) => {
      const id = crypto.randomUUID()
      const filename = item.getFilename()
      const savePath = item.getSavePath()
      const url = item.getURL()
      const totalBytes = item.getTotalBytes()
      const mimeType = item.getMimeType()
      const now = Date.now()

      // Save to database
      try {
        this.db
          .prepare(
            'INSERT INTO downloads (id, url, filename, save_path, total_bytes, received_bytes, state, started_at, mime_type, is_paused) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .run(id, url, filename, savePath, totalBytes, 0, 'progressing', now, mimeType, 0)
      } catch (err) {
        console.error('Failed to save download record:', err)
      }

      this.activeDownloads.set(id, item)

      const downloadInfo: OrbitDownloadItem = {
        id,
        url,
        filename,
        savePath,
        totalBytes,
        receivedBytes: 0,
        state: 'progressing',
        startedAt: now,
        completedAt: null,
        mimeType,
        isPaused: false
      }

      this.mainWindow.webContents.send(IPC.DOWNLOAD_STARTED, downloadInfo)

      item.on('updated', (_event, state) => {
        const receivedBytes = item.getReceivedBytes()
        const isPaused = state === 'interrupted'

        downloadInfo.receivedBytes = receivedBytes
        downloadInfo.isPaused = isPaused
        downloadInfo.savePath = item.getSavePath()
        downloadInfo.totalBytes = item.getTotalBytes()

        try {
          this.db
            .prepare(
              'UPDATE downloads SET received_bytes = ?, is_paused = ?, save_path = ?, total_bytes = ? WHERE id = ?'
            )
            .run(receivedBytes, isPaused ? 1 : 0, downloadInfo.savePath, downloadInfo.totalBytes, id)
        } catch (err) {
          console.error('Failed to update download:', err)
        }

        this.mainWindow.webContents.send(IPC.DOWNLOAD_PROGRESS, { ...downloadInfo })
      })

      item.once('done', (_event, state) => {
        const completedAt = Date.now()
        const finalState = state === 'completed' ? 'completed' : 'cancelled'

        downloadInfo.state = finalState
        downloadInfo.completedAt = completedAt
        downloadInfo.receivedBytes = item.getReceivedBytes()

        try {
          this.db
            .prepare('UPDATE downloads SET state = ?, completed_at = ?, received_bytes = ? WHERE id = ?')
            .run(finalState, completedAt, downloadInfo.receivedBytes, id)
        } catch (err) {
          console.error('Failed to finalize download:', err)
        }

        this.activeDownloads.delete(id)
        this.mainWindow.webContents.send(IPC.DOWNLOAD_COMPLETED, { ...downloadInfo })
      })
    })
  }

  pause(id: string): void {
    const item = this.activeDownloads.get(id)
    if (item) item.pause()
  }

  resume(id: string): void {
    const item = this.activeDownloads.get(id)
    if (item && item.canResume()) item.resume()
  }

  cancel(id: string): void {
    const item = this.activeDownloads.get(id)
    if (item) item.cancel()
  }

  async openFile(id: string): Promise<void> {
    try {
      const row = this.db.prepare('SELECT save_path FROM downloads WHERE id = ?').get(id) as
        | { save_path: string }
        | undefined
      if (row) await shell.openPath(row.save_path)
    } catch (err) {
      console.error('Failed to open download:', err)
    }
  }

  showInFolder(id: string): void {
    try {
      const row = this.db.prepare('SELECT save_path FROM downloads WHERE id = ?').get(id) as
        | { save_path: string }
        | undefined
      if (row) shell.showItemInFolder(row.save_path)
    } catch (err) {
      console.error('Failed to show in folder:', err)
    }
  }

  getAll(): OrbitDownloadItem[] {
    try {
      const rows = this.db
        .prepare('SELECT * FROM downloads ORDER BY started_at DESC')
        .all() as DownloadRow[]
      return rows.map(this.rowToDownload)
    } catch (err) {
      console.error('Failed to get downloads:', err)
      return []
    }
  }

  clear(): void {
    try {
      this.db.prepare("DELETE FROM downloads WHERE state != 'progressing'").run()
    } catch (err) {
      console.error('Failed to clear downloads:', err)
    }
  }

  private rowToDownload(row: DownloadRow): OrbitDownloadItem {
    return {
      id: row.id,
      url: row.url,
      filename: row.filename,
      savePath: row.save_path,
      totalBytes: row.total_bytes,
      receivedBytes: row.received_bytes,
      state: row.state as OrbitDownloadItem['state'],
      startedAt: row.started_at,
      completedAt: row.completed_at,
      mimeType: row.mime_type,
      isPaused: row.is_paused === 1
    }
  }
}

interface DownloadRow {
  id: string
  url: string
  filename: string
  save_path: string
  total_bytes: number
  received_bytes: number
  state: string
  started_at: number
  completed_at: number | null
  mime_type: string
  is_paused: number
}
