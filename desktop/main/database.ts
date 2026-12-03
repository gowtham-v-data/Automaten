import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'

let db: Database.Database

export function initDatabase(): void {
  const dbPath = join(app.getPath('userData'), 'orbit.db')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS bookmarks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT,
      parent_id TEXT,
      is_folder INTEGER NOT NULL DEFAULT 0,
      favicon TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS history (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      title TEXT NOT NULL,
      favicon TEXT,
      visited_at INTEGER NOT NULL,
      visit_count INTEGER NOT NULL DEFAULT 1
    );
    CREATE INDEX IF NOT EXISTS idx_history_url ON history(url);
    CREATE INDEX IF NOT EXISTS idx_history_visited_at ON history(visited_at DESC);

    CREATE TABLE IF NOT EXISTS downloads (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      filename TEXT NOT NULL,
      save_path TEXT NOT NULL,
      total_bytes INTEGER NOT NULL DEFAULT 0,
      received_bytes INTEGER NOT NULL DEFAULT 0,
      state TEXT NOT NULL DEFAULT 'progressing',
      started_at INTEGER NOT NULL,
      completed_at INTEGER,
      mime_type TEXT,
      is_paused INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL DEFAULT '👤',
      is_default INTEGER NOT NULL DEFAULT 0,
      is_incognito INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      tabs TEXT NOT NULL,
      active_tab_id TEXT,
      tab_groups TEXT,
      saved_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_passwords (
      id TEXT PRIMARY KEY,
      origin TEXT NOT NULL,
      username TEXT NOT NULL,
      password_enc TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS extensions (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      version TEXT NOT NULL DEFAULT '1.0.0',
      path TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      installed_at INTEGER NOT NULL
    );
  `)

  // Create default profile if none exists
  const profileCount = db.prepare('SELECT COUNT(*) as count FROM profiles').get() as { count: number }
  if (profileCount.count === 0) {
    db.prepare(
      'INSERT INTO profiles (id, name, avatar, is_default, is_incognito, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run('default', 'Default', '👤', 1, 0, Date.now())
  }

  // Create bookmarks bar root folder if not exists
  const barFolder = db.prepare('SELECT id FROM bookmarks WHERE id = ?').get('bookmarks-bar')
  if (!barFolder) {
    db.prepare(
      'INSERT INTO bookmarks (id, title, url, parent_id, is_folder, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run('bookmarks-bar', 'Bookmarks Bar', null, null, 1, 0, Date.now())
  }

  // Insert default settings if empty
  const settingsCount = db.prepare('SELECT COUNT(*) as count FROM settings').get() as { count: number }
  if (settingsCount.count === 0) {
    const defaults: Record<string, string> = {
      searchEngine: JSON.stringify('google'),
      homepage: JSON.stringify('about:blank'),
      newTabPage: JSON.stringify('orbit'),
      theme: JSON.stringify('dark'),
      showBookmarksBar: JSON.stringify(true),
      restoreSessionOnStartup: JSON.stringify(true),
      defaultZoomLevel: JSON.stringify(100)
    }
    const insert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
    const insertMany = db.transaction(() => {
      for (const [key, value] of Object.entries(defaults)) {
        insert.run(key, value)
      }
    })
    insertMany()
  }
}

export function getDb(): Database.Database {
  if (!db) throw new Error('Database not initialized. Call initDatabase() first.')
  return db
}
