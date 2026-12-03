import type Database from 'better-sqlite3'
import type { BrowserSettings } from '@shared/types'

const DEFAULT_SETTINGS: BrowserSettings = {
  searchEngine: 'google',
  homepage: 'about:blank',
  newTabPage: 'orbit',
  theme: 'dark',
  showBookmarksBar: true,
  restoreSessionOnStartup: true,
  defaultZoomLevel: 100
}

export class SettingsStore {
  private db: Database.Database

  constructor(db: Database.Database) {
    this.db = db
  }

  get<K extends keyof BrowserSettings>(key: K): BrowserSettings[K] {
    try {
      const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
        | { value: string }
        | undefined
      if (row) {
        return JSON.parse(row.value)
      }
      return DEFAULT_SETTINGS[key]
    } catch {
      return DEFAULT_SETTINGS[key]
    }
  }

  set<K extends keyof BrowserSettings>(key: K, value: BrowserSettings[K]): void {
    try {
      const json = JSON.stringify(value)
      this.db
        .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
        .run(key, json)
    } catch (err) {
      console.error('Failed to save setting:', key, err)
    }
  }

  getAll(): BrowserSettings {
    try {
      const rows = this.db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
      const settings = { ...DEFAULT_SETTINGS }
      for (const row of rows) {
        try {
          ;(settings as Record<string, unknown>)[row.key] = JSON.parse(row.value)
        } catch {
          // skip malformed values
        }
      }
      return settings
    } catch {
      return { ...DEFAULT_SETTINGS }
    }
  }
}
