import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import { BookmarkStore } from './bookmark-store'
import { BrowserImportResult, DetectedBrowserSource } from '@shared/types'

interface ChromeBookmarkNode {
  type?: string
  name?: string
  url?: string
  children?: ChromeBookmarkNode[]
}

export class BrowserImporter {
  constructor(private bookmarkStore: BookmarkStore) {}

  detectInstalledBrowsers(): DetectedBrowserSource[] {
    const candidates: DetectedBrowserSource[] = []
    const home = homedir()
    const localAppData = process.env.LOCALAPPDATA || join(home, 'AppData', 'Local')

    const paths: { id: string; name: string; bookmarksPath: string }[] =
      process.platform === 'win32'
        ? [
            { id: 'chrome', name: 'Google Chrome', bookmarksPath: join(localAppData, 'Google', 'Chrome', 'User Data', 'Default', 'Bookmarks') },
            { id: 'edge', name: 'Microsoft Edge', bookmarksPath: join(localAppData, 'Microsoft', 'Edge', 'User Data', 'Default', 'Bookmarks') },
            { id: 'brave', name: 'Brave', bookmarksPath: join(localAppData, 'BraveSoftware', 'Brave-Browser', 'User Data', 'Default', 'Bookmarks') },
          ]
        : process.platform === 'darwin'
          ? [
              { id: 'chrome', name: 'Google Chrome', bookmarksPath: join(home, 'Library', 'Application Support', 'Google', 'Chrome', 'Default', 'Bookmarks') },
              { id: 'edge', name: 'Microsoft Edge', bookmarksPath: join(home, 'Library', 'Application Support', 'Microsoft Edge', 'Default', 'Bookmarks') },
              { id: 'brave', name: 'Brave', bookmarksPath: join(home, 'Library', 'Application Support', 'BraveSoftware', 'Brave-Browser', 'Default', 'Bookmarks') },
            ]
          : [
              { id: 'chrome', name: 'Google Chrome', bookmarksPath: join(home, '.config', 'google-chrome', 'Default', 'Bookmarks') },
              { id: 'chromium', name: 'Chromium', bookmarksPath: join(home, '.config', 'chromium', 'Default', 'Bookmarks') },
              { id: 'brave', name: 'Brave', bookmarksPath: join(home, '.config', 'BraveSoftware', 'Brave-Browser', 'Default', 'Bookmarks') },
            ]

    for (const p of paths) {
      if (existsSync(p.bookmarksPath)) {
        candidates.push(p)
      }
    }
    return candidates
  }

  importFromFile(filePath: string, sourceName = 'External Browser'): BrowserImportResult {
    try {
      if (!existsSync(filePath)) {
        return { ok: false, source: sourceName, bookmarksImported: 0, error: 'Bookmarks file not found.' }
      }
      const raw = readFileSync(filePath, 'utf8')
      let count = 0

      if (raw.trim().startsWith('{')) {
        const parsed = JSON.parse(raw) as { roots?: Record<string, ChromeBookmarkNode> }
        const roots = parsed.roots || {}
        const walk = (node: ChromeBookmarkNode, parentId: string | undefined) => {
          if (node.type === 'url' && node.url) {
            this.bookmarkStore.create({
              title: node.name || node.url,
              url: node.url,
              parentId,
              isFolder: false,
            })
            count++
            return
          }
          if (node.children && node.children.length > 0) {
            let folderId = parentId
            if (node.name && node.name !== 'Bookmarks bar' && node.name !== 'Other bookmarks') {
              const folder = this.bookmarkStore.create({
                title: node.name,
                parentId,
                isFolder: true,
              })
              folderId = folder.id
            }
            for (const child of node.children) {
              walk(child, folderId)
            }
          }
        }
        if (roots.bookmark_bar) walk(roots.bookmark_bar, 'bookmarks-bar')
        if (roots.other) walk(roots.other, undefined)
      } else {
        // Netscape HTML bookmarks format (<A HREF="...">Title</A>)
        const anchorRegex = /<A\s+[^>]*HREF="([^"]+)"[^>]*>([^<]*)<\/A>/gi
        let match: RegExpExecArray | null
        while ((match = anchorRegex.exec(raw)) !== null) {
          const url = match[1]
          const title = match[2] || url
          if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
            this.bookmarkStore.create({
              title,
              url,
              parentId: 'bookmarks-bar',
              isFolder: false,
            })
            count++
          }
        }
      }

      return { ok: true, source: sourceName, bookmarksImported: count }
    } catch (err) {
      return {
        ok: false,
        source: sourceName,
        bookmarksImported: 0,
        error: err instanceof Error ? err.message : String(err),
      }
    }
  }
}
