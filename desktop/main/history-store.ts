import type Database from 'better-sqlite3'
import type { HistoryEntry } from '@shared/types'

export class HistoryStore {
  private db: Database.Database

  constructor(db: Database.Database) {
    this.db = db
  }

  addEntry(url: string, title: string, favicon?: string | null): void {
    try {
      // Skip internal URLs
      if (!url || url === '' || url.startsWith('devtools://') || url === 'about:blank') return

      const existing = this.db.prepare('SELECT id, visit_count FROM history WHERE url = ?').get(url) as
        | { id: string; visit_count: number }
        | undefined

      if (existing) {
        this.db
          .prepare('UPDATE history SET title = ?, favicon = ?, visited_at = ?, visit_count = ? WHERE id = ?')
          .run(title, favicon || null, Date.now(), existing.visit_count + 1, existing.id)
      } else {
        const id = crypto.randomUUID()
        this.db
          .prepare(
            'INSERT INTO history (id, url, title, favicon, visited_at, visit_count) VALUES (?, ?, ?, ?, ?, ?)'
          )
          .run(id, url, title, favicon || null, Date.now(), 1)
      }
    } catch (err) {
      console.error('Failed to add history entry:', err)
    }
  }

  search(query: string, limit: number = 50): HistoryEntry[] {
    try {
      const pattern = `%${query}%`
      const rows = this.db
        .prepare(
          'SELECT * FROM history WHERE title LIKE ? OR url LIKE ? ORDER BY visited_at DESC LIMIT ?'
        )
        .all(pattern, pattern, limit) as HistoryRow[]
      return rows.map(this.rowToEntry)
    } catch (err) {
      console.error('Failed to search history:', err)
      return []
    }
  }

  getRecent(limit: number = 100): HistoryEntry[] {
    try {
      const rows = this.db
        .prepare('SELECT * FROM history ORDER BY visited_at DESC LIMIT ?')
        .all(limit) as HistoryRow[]
      return rows.map(this.rowToEntry)
    } catch (err) {
      console.error('Failed to get recent history:', err)
      return []
    }
  }

  delete(id: string): void {
    try {
      this.db.prepare('DELETE FROM history WHERE id = ?').run(id)
    } catch (err) {
      console.error('Failed to delete history entry:', err)
    }
  }

  clear(): void {
    try {
      this.db.prepare('DELETE FROM history').run()
    } catch (err) {
      console.error('Failed to clear history:', err)
    }
  }

  private rowToEntry(row: HistoryRow): HistoryEntry {
    return {
      id: row.id,
      url: row.url,
      title: row.title,
      favicon: row.favicon,
      visitedAt: row.visited_at,
      visitCount: row.visit_count
    }
  }
}

interface HistoryRow {
  id: string
  url: string
  title: string
  favicon: string | null
  visited_at: number
  visit_count: number
}
