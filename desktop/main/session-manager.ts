import type Database from 'better-sqlite3'
import type { SessionData } from '@shared/types'
import type { TabManager } from './tab-manager'

export class SessionManager {
  private db: Database.Database
  private tabManager: TabManager

  constructor(db: Database.Database, tabManager: TabManager) {
    this.db = db
    this.tabManager = tabManager
  }

  save(): void {
    try {
      const tabs = this.tabManager.getAllTabs()
      const tabData = tabs.map((t) => ({
        url: t.url,
        title: t.title,
        isPinned: t.isPinned,
        groupId: t.groupId
      }))
      const activeTabId = this.tabManager.getActiveTabId()

      const id = 'current-session'
      const profileId = 'default'
      const now = Date.now()

      this.db
        .prepare(
          `INSERT INTO sessions (id, profile_id, tabs, active_tab_id, tab_groups, saved_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             tabs = excluded.tabs,
             active_tab_id = excluded.active_tab_id,
             tab_groups = excluded.tab_groups,
             saved_at = excluded.saved_at`
        )
        .run(id, profileId, JSON.stringify(tabData), activeTabId, JSON.stringify([]), now)
    } catch (err) {
      console.error('Failed to save session:', err)
    }
  }

  restore(): SessionData | null {
    try {
      const row = this.db
        .prepare('SELECT * FROM sessions ORDER BY saved_at DESC LIMIT 1')
        .get() as SessionRow | undefined

      if (!row) return null

      return {
        id: row.id,
        profileId: row.profile_id,
        tabs: JSON.parse(row.tabs),
        activeTabId: row.active_tab_id,
        tabGroups: row.tab_groups ? JSON.parse(row.tab_groups) : [],
        savedAt: row.saved_at
      }
    } catch (err) {
      console.error('Failed to restore session:', err)
      return null
    }
  }

  getAll(): SessionData[] {
    try {
      const rows = this.db
        .prepare('SELECT * FROM sessions ORDER BY saved_at DESC')
        .all() as SessionRow[]

      return rows.map((row) => ({
        id: row.id,
        profileId: row.profile_id,
        tabs: JSON.parse(row.tabs),
        activeTabId: row.active_tab_id,
        tabGroups: row.tab_groups ? JSON.parse(row.tab_groups) : [],
        savedAt: row.saved_at
      }))
    } catch (err) {
      console.error('Failed to get sessions:', err)
      return []
    }
  }
}

interface SessionRow {
  id: string
  profile_id: string
  tabs: string
  active_tab_id: string | null
  tab_groups: string | null
  saved_at: number
}
