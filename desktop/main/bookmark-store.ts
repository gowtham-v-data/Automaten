import type Database from 'better-sqlite3'
import type { BookmarkNode } from '@shared/types'

const BOOKMARKS_BAR_ID = 'bookmarks-bar'

export class BookmarkStore {
  private db: Database.Database

  constructor(db: Database.Database) {
    this.db = db
  }

  getAll(): BookmarkNode[] {
    try {
      const rows = this.db
        .prepare('SELECT * FROM bookmarks ORDER BY sort_order ASC, created_at ASC')
        .all() as BookmarkRow[]
      return this.buildTree(rows)
    } catch (err) {
      console.error('Failed to get bookmarks:', err)
      return []
    }
  }

  create(data: { title: string; url?: string; parentId?: string; isFolder?: boolean }): BookmarkNode {
    const id = crypto.randomUUID()
    const parentId = data.parentId || BOOKMARKS_BAR_ID
    const isFolder = data.isFolder ? 1 : 0
    const now = Date.now()

    // Get next sort order
    const maxOrder = this.db
      .prepare('SELECT MAX(sort_order) as max_order FROM bookmarks WHERE parent_id = ?')
      .get(parentId) as { max_order: number | null }
    const sortOrder = (maxOrder.max_order ?? -1) + 1

    this.db
      .prepare(
        'INSERT INTO bookmarks (id, title, url, parent_id, is_folder, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(id, data.title, data.url || null, parentId, isFolder, sortOrder, now)

    return {
      id,
      title: data.title,
      url: data.url || null,
      parentId,
      isFolder: !!data.isFolder,
      favicon: null,
      order: sortOrder,
      createdAt: now
    }
  }

  update(id: string, data: Partial<Pick<BookmarkNode, 'title' | 'url'>>): BookmarkNode {
    const existing = this.db.prepare('SELECT * FROM bookmarks WHERE id = ?').get(id) as BookmarkRow | undefined
    if (!existing) throw new Error(`Bookmark not found: ${id}`)

    if (data.title !== undefined) {
      this.db.prepare('UPDATE bookmarks SET title = ? WHERE id = ?').run(data.title, id)
    }
    if (data.url !== undefined) {
      this.db.prepare('UPDATE bookmarks SET url = ? WHERE id = ?').run(data.url, id)
    }

    const updated = this.db.prepare('SELECT * FROM bookmarks WHERE id = ?').get(id) as BookmarkRow
    return this.rowToNode(updated)
  }

  delete(id: string): void {
    try {
      if (id === BOOKMARKS_BAR_ID) return // Prevent deleting root folder

      // Delete children recursively if folder
      const children = this.db
        .prepare('SELECT id, is_folder FROM bookmarks WHERE parent_id = ?')
        .all(id) as { id: string; is_folder: number }[]

      const deleteRecursive = this.db.transaction(() => {
        for (const child of children) {
          this.delete(child.id)
        }
        this.db.prepare('DELETE FROM bookmarks WHERE id = ?').run(id)
      })
      deleteRecursive()
    } catch (err) {
      console.error('Failed to delete bookmark:', err)
    }
  }

  getBarItems(): BookmarkNode[] {
    try {
      const rows = this.db
        .prepare('SELECT * FROM bookmarks WHERE parent_id = ? ORDER BY sort_order ASC')
        .all(BOOKMARKS_BAR_ID) as BookmarkRow[]
      return rows.map((r) => this.rowToNode(r))
    } catch (err) {
      console.error('Failed to get bar items:', err)
      return []
    }
  }

  move(id: string, parentId: string | null, order: number): void {
    try {
      const targetParent = parentId || BOOKMARKS_BAR_ID
      this.db
        .prepare('UPDATE bookmarks SET parent_id = ?, sort_order = ? WHERE id = ?')
        .run(targetParent, order, id)
    } catch (err) {
      console.error('Failed to move bookmark:', err)
    }
  }

  isBookmarked(url: string): boolean {
    const row = this.db
      .prepare('SELECT id FROM bookmarks WHERE url = ? AND is_folder = 0 LIMIT 1')
      .get(url) as { id: string } | undefined
    return !!row
  }

  removeByUrl(url: string): void {
    this.db.prepare('DELETE FROM bookmarks WHERE url = ? AND is_folder = 0').run(url)
  }

  private buildTree(rows: BookmarkRow[]): BookmarkNode[] {
    const nodeMap = new Map<string, BookmarkNode>()
    const roots: BookmarkNode[] = []

    for (const row of rows) {
      nodeMap.set(row.id, { ...this.rowToNode(row), children: row.is_folder ? [] : undefined })
    }

    for (const node of nodeMap.values()) {
      if (node.parentId && nodeMap.has(node.parentId)) {
        nodeMap.get(node.parentId)!.children?.push(node)
      } else if (!node.parentId) {
        roots.push(node)
      }
    }

    return roots
  }

  private rowToNode(row: BookmarkRow): BookmarkNode {
    return {
      id: row.id,
      title: row.title,
      url: row.url,
      parentId: row.parent_id,
      isFolder: row.is_folder === 1,
      favicon: row.favicon,
      order: row.sort_order,
      createdAt: row.created_at
    }
  }
}

interface BookmarkRow {
  id: string
  title: string
  url: string | null
  parent_id: string | null
  is_folder: number
  favicon: string | null
  sort_order: number
  created_at: number
}
