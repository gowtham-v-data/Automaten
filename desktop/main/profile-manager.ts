import type Database from 'better-sqlite3'
import type { BrowserProfile } from '@shared/types'

export class ProfileManager {
  private db: Database.Database
  private currentProfileId: string = 'default'

  constructor(db: Database.Database) {
    this.db = db
  }

  getAll(): BrowserProfile[] {
    try {
      const rows = this.db
        .prepare('SELECT * FROM profiles ORDER BY is_default DESC, created_at ASC')
        .all() as ProfileRow[]
      return rows.map(this.rowToProfile)
    } catch (err) {
      console.error('Failed to get profiles:', err)
      return []
    }
  }

  create(data: { name: string; avatar?: string }): BrowserProfile {
    const id = crypto.randomUUID()
    const now = Date.now()
    const avatar = data.avatar || '👤'

    this.db
      .prepare(
        'INSERT INTO profiles (id, name, avatar, is_default, is_incognito, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(id, data.name, avatar, 0, 0, now)

    return {
      id,
      name: data.name,
      avatar,
      isDefault: false,
      isIncognito: false,
      createdAt: now
    }
  }

  getCurrent(): BrowserProfile {
    try {
      const row = this.db.prepare('SELECT * FROM profiles WHERE id = ?').get(this.currentProfileId) as
        | ProfileRow
        | undefined
      if (row) return this.rowToProfile(row)

      // Fall back to default profile
      const defaultRow = this.db.prepare('SELECT * FROM profiles WHERE is_default = 1').get() as ProfileRow
      return this.rowToProfile(defaultRow)
    } catch (err) {
      console.error('Failed to get current profile:', err)
      return {
        id: 'default',
        name: 'Default',
        avatar: '👤',
        isDefault: true,
        isIncognito: false,
        createdAt: Date.now()
      }
    }
  }

  switchTo(profileId: string): void {
    const exists = this.db.prepare('SELECT id FROM profiles WHERE id = ?').get(profileId)
    if (!exists) throw new Error(`Profile not found: ${profileId}`)
    this.currentProfileId = profileId
  }

  delete(profileId: string): void {
    if (profileId === 'default') throw new Error('Cannot delete default profile')
    try {
      this.db.prepare('DELETE FROM profiles WHERE id = ? AND is_default = 0').run(profileId)
      if (this.currentProfileId === profileId) {
        this.currentProfileId = 'default'
      }
    } catch (err) {
      console.error('Failed to delete profile:', err)
    }
  }

  update(profileId: string, data: Partial<Pick<BrowserProfile, 'name' | 'avatar'>>): BrowserProfile {
    const existing = this.db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId) as
      | ProfileRow
      | undefined
    if (!existing) throw new Error(`Profile not found: ${profileId}`)

    if (data.name !== undefined) {
      this.db.prepare('UPDATE profiles SET name = ? WHERE id = ?').run(data.name, profileId)
    }
    if (data.avatar !== undefined) {
      this.db.prepare('UPDATE profiles SET avatar = ? WHERE id = ?').run(data.avatar, profileId)
    }

    const updated = this.db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId) as ProfileRow
    return this.rowToProfile(updated)
  }

  private rowToProfile(row: ProfileRow): BrowserProfile {
    return {
      id: row.id,
      name: row.name,
      avatar: row.avatar,
      isDefault: row.is_default === 1,
      isIncognito: row.is_incognito === 1,
      createdAt: row.created_at
    }
  }
}

interface ProfileRow {
  id: string
  name: string
  avatar: string
  is_default: number
  is_incognito: number
  created_at: number
}
