import { safeStorage } from 'electron'
import { randomUUID } from 'crypto'
import { getDb } from './database'
import { SavedPassword } from '@shared/types'

interface PasswordRow {
  id: string
  origin: string
  username: string
  password_enc: string
  created_at: number
  updated_at: number
}

function encryptSecret(plain: string): string {
  try {
    if (safeStorage.isEncryptionAvailable()) {
      return 'safe:' + safeStorage.encryptString(plain).toString('base64')
    }
  } catch {
    // Fallback if OS keyring unavailable
  }
  return 'b64:' + Buffer.from(plain, 'utf8').toString('base64')
}

function decryptSecret(encoded: string): string {
  try {
    if (encoded.startsWith('safe:') && safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(Buffer.from(encoded.slice(5), 'base64'))
    }
    if (encoded.startsWith('b64:')) {
      return Buffer.from(encoded.slice(4), 'base64').toString('utf8')
    }
  } catch {
    return ''
  }
  return encoded
}

export class PasswordManager {
  private mapRow(row: PasswordRow): SavedPassword {
    return {
      id: row.id,
      origin: row.origin,
      username: row.username,
      password: decryptSecret(row.password_enc),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }

  getAll(): SavedPassword[] {
    const db = getDb()
    const rows = db.prepare('SELECT * FROM saved_passwords ORDER BY updated_at DESC').all() as PasswordRow[]
    return rows.map((r) => this.mapRow(r))
  }

  getForUrl(url: string): SavedPassword[] {
    let origin = url
    try {
      origin = new URL(url).origin
    } catch {
      // keep raw
    }
    const db = getDb()
    const rows = db
      .prepare('SELECT * FROM saved_passwords WHERE origin = ? OR origin LIKE ? ORDER BY updated_at DESC')
      .all(origin, `%${origin}%`) as PasswordRow[]
    return rows.map((r) => this.mapRow(r))
  }

  save(originInput: string, username: string, password: string): SavedPassword {
    let origin = originInput.trim()
    try {
      origin = new URL(origin.includes('://') ? origin : `https://${origin}`).origin
    } catch {
      // keep normalized input
    }
    const db = getDb()
    const now = Date.now()
    const existing = db
      .prepare('SELECT * FROM saved_passwords WHERE origin = ? AND username = ?')
      .get(origin, username) as PasswordRow | undefined

    const enc = encryptSecret(password)
    if (existing) {
      db.prepare('UPDATE saved_passwords SET password_enc = ?, updated_at = ? WHERE id = ?').run(
        enc,
        now,
        existing.id
      )
      const updated = db.prepare('SELECT * FROM saved_passwords WHERE id = ?').get(existing.id) as PasswordRow
      return this.mapRow(updated)
    }

    const id = randomUUID()
    db.prepare(
      'INSERT INTO saved_passwords (id, origin, username, password_enc, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, origin, username, enc, now, now)
    const created = db.prepare('SELECT * FROM saved_passwords WHERE id = ?').get(id) as PasswordRow
    return this.mapRow(created)
  }

  delete(id: string): void {
    const db = getDb()
    db.prepare('DELETE FROM saved_passwords WHERE id = ?').run(id)
  }
}
