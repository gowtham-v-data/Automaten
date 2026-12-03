import { create } from 'zustand'
import type { BookmarkNode } from '@shared/types'

interface BookmarkState {
  bookmarks: BookmarkNode[]
  barItems: BookmarkNode[]
  loaded: boolean
  load: () => Promise<void>
  createBookmark: (data: { title: string; url?: string; parentId?: string; isFolder?: boolean }) => Promise<void>
  updateBookmark: (id: string, data: Partial<Pick<BookmarkNode, 'title' | 'url'>>) => Promise<void>
  deleteBookmark: (id: string) => Promise<void>
  isUrlBookmarked: (url: string) => boolean
}

export const useBookmarkStore = create<BookmarkState>((set, get) => ({
  bookmarks: [],
  barItems: [],
  loaded: false,

  load: async () => {
    try {
      const [bookmarks, barItems] = await Promise.all([
        window.orbit.bookmarks.getAll(),
        window.orbit.bookmarks.getBarItems()
      ])
      set({ bookmarks, barItems, loaded: true })
    } catch (err) {
      console.error('Failed to load bookmarks:', err)
    }
  },

  createBookmark: async (data) => {
    try {
      await window.orbit.bookmarks.create(data)
      await get().load()
    } catch (err) {
      console.error('Failed to create bookmark:', err)
    }
  },

  updateBookmark: async (id, data) => {
    try {
      await window.orbit.bookmarks.update(id, data)
      await get().load()
    } catch (err) {
      console.error('Failed to update bookmark:', err)
    }
  },

  deleteBookmark: async (id) => {
    try {
      await window.orbit.bookmarks.delete(id)
      await get().load()
    } catch (err) {
      console.error('Failed to delete bookmark:', err)
    }
  },

  isUrlBookmarked: (url) => {
    const { barItems, bookmarks } = get()
    const allItems = [...barItems, ...flattenBookmarks(bookmarks)]
    return allItems.some((b) => b.url === url && !b.isFolder)
  }
}))

function flattenBookmarks(nodes: BookmarkNode[]): BookmarkNode[] {
  const result: BookmarkNode[] = []
  for (const node of nodes) {
    result.push(node)
    if (node.children) {
      result.push(...flattenBookmarks(node.children))
    }
  }
  return result
}
