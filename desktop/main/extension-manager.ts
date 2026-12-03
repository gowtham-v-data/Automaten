import { session } from 'electron'
import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { randomUUID } from 'crypto'
import { getDb } from './database'
import { ExtensionInfo } from '@shared/types'

interface ExtensionRow {
  id: string
  name: string
  version: string
  path: string
  enabled: number
  installed_at: number
}

export class ExtensionManager {
  private mapRow(row: ExtensionRow): ExtensionInfo {
    return {
      id: row.id,
      name: row.name,
      version: row.version,
      path: row.path,
      enabled: row.enabled === 1,
      installedAt: row.installed_at,
    }
  }

  getAll(): ExtensionInfo[] {
    const db = getDb()
    const rows = db.prepare('SELECT * FROM extensions ORDER BY installed_at DESC').all() as ExtensionRow[]
    return rows.map((r) => this.mapRow(r))
  }

  async loadStartupExtensions(): Promise<void> {
    const enabled = this.getAll().filter((e) => e.enabled && existsSync(e.path))
    for (const ext of enabled) {
      try {
        await session.defaultSession.loadExtension(ext.path, { allowFileAccess: true })
      } catch (err) {
        console.warn(`[Extensions] Failed to load ${ext.name} from ${ext.path}:`, err)
      }
    }
  }

  async loadUnpacked(dirPath: string): Promise<ExtensionInfo> {
    const manifestPath = join(dirPath, 'manifest.json')
    if (!existsSync(manifestPath)) {
      throw new Error('Selected folder does not contain a valid manifest.json')
    }
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { name?: string; version?: string }
    const loaded = await session.defaultSession.loadExtension(dirPath, { allowFileAccess: true })

    const db = getDb()
    const existing = db.prepare('SELECT * FROM extensions WHERE path = ?').get(dirPath) as ExtensionRow | undefined
    const id = existing?.id || loaded.id || randomUUID()
    const name = loaded.name || manifest.name || 'Unpacked Extension'
    const version = manifest.version || '1.0.0'
    const now = Date.now()

    if (existing) {
      db.prepare('UPDATE extensions SET name = ?, version = ?, enabled = 1 WHERE id = ?').run(name, version, id)
    } else {
      db.prepare(
        'INSERT INTO extensions (id, name, version, path, enabled, installed_at) VALUES (?, ?, ?, ?, 1, ?)'
      ).run(id, name, version, dirPath, now)
    }
    const row = db.prepare('SELECT * FROM extensions WHERE id = ?').get(id) as ExtensionRow
    return this.mapRow(row)
  }

  async remove(id: string): Promise<void> {
    const db = getDb()
    const row = db.prepare('SELECT * FROM extensions WHERE id = ?').get(id) as ExtensionRow | undefined
    if (row) {
      try {
        await session.defaultSession.removeExtension(row.id)
      } catch {
        // ignore if not currently loaded in session
      }
      db.prepare('DELETE FROM extensions WHERE id = ?').run(id)
    }
  }
}
