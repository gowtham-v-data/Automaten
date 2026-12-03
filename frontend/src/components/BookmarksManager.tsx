import { useState, useEffect } from 'react'
import { ChevronRight, ChevronDown, Globe, FolderClosed, Trash2, Pencil, Plus, FolderPlus, Bookmark } from 'lucide-react'
import { useBookmarkStore } from '@/stores/bookmarkStore'
import { useTabStore } from '@/stores/tabStore'
import type { BookmarkNode } from '@shared/types'

export default function BookmarksManager() {
  const bookmarks = useBookmarkStore((s) => s.bookmarks)
  const loaded = useBookmarkStore((s) => s.loaded)
  const load = useBookmarkStore((s) => s.load)
  const createBookmark = useBookmarkStore((s) => s.createBookmark)
  const deleteBookmark = useBookmarkStore((s) => s.deleteBookmark)
  const [showAddForm, setShowAddForm] = useState(false)
  const [addTitle, setAddTitle] = useState('')
  const [addUrl, setAddUrl] = useState('')

  useEffect(() => {
    if (!loaded) load()
  }, [loaded, load])

  const handleAdd = () => {
    if (!addTitle.trim()) return
    createBookmark({ title: addTitle.trim(), url: addUrl.trim() || undefined })
    setAddTitle('')
    setAddUrl('')
    setShowAddForm(false)
  }

  const handleAddFolder = () => {
    const name = 'New Folder'
    createBookmark({ title: name, isFolder: true })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-1 p-2 border-b border-chrome-border">
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-chrome-hover transition-colors"
          title="Add bookmark"
        >
          <Plus size={12} /> Bookmark
        </button>
        <button
          onClick={handleAddFolder}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-chrome-hover transition-colors"
          title="Add folder"
        >
          <FolderPlus size={12} /> Folder
        </button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div className="p-3 border-b border-chrome-border space-y-2">
          <input
            type="text"
            value={addTitle}
            onChange={(e) => setAddTitle(e.target.value)}
            placeholder="Title"
            className="w-full h-7 px-2 bg-chrome-surface rounded text-xs text-chrome-text outline-none border border-chrome-border focus:border-orbit-500"
            autoFocus
          />
          <input
            type="text"
            value={addUrl}
            onChange={(e) => setAddUrl(e.target.value)}
            placeholder="URL (optional for folders)"
            className="w-full h-7 px-2 bg-chrome-surface rounded text-xs text-chrome-text outline-none border border-chrome-border focus:border-orbit-500"
          />
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              className="px-3 py-1 bg-orbit-600 text-white text-xs rounded hover:bg-orbit-700 transition-colors"
            >
              Add
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1 text-xs text-chrome-text-secondary hover:bg-chrome-hover rounded transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Tree */}
      <div className="flex-1 overflow-y-auto">
        {bookmarks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-chrome-text-secondary">
            <Bookmark size={32} className="mb-2 opacity-50" />
            <p className="text-sm">No bookmarks</p>
          </div>
        ) : (
          bookmarks.map((node) => (
            <BookmarkTreeItem key={node.id} node={node} depth={0} onDelete={deleteBookmark} />
          ))
        )}
      </div>
    </div>
  )
}

function BookmarkTreeItem({
  node,
  depth,
  onDelete
}: {
  node: BookmarkNode
  depth: number
  onDelete: (id: string) => void
}) {
  const [expanded, setExpanded] = useState(depth === 0)
  const activeTab = useTabStore((s) => s.getActiveTab())
  const navigateTab = useTabStore((s) => s.navigateTab)

  const handleClick = () => {
    if (node.isFolder) {
      setExpanded(!expanded)
    } else if (node.url && activeTab) {
      navigateTab(activeTab.id, node.url)
    }
  }

  return (
    <div>
      <div
        className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-chrome-hover cursor-pointer group"
        style={{ paddingLeft: `${12 + depth * 16}px` }}
        onClick={handleClick}
      >
        {node.isFolder && (
          <span className="shrink-0">
            {expanded ? (
              <ChevronDown size={12} className="text-chrome-text-secondary" />
            ) : (
              <ChevronRight size={12} className="text-chrome-text-secondary" />
            )}
          </span>
        )}
        {!node.isFolder && <span className="w-3 shrink-0" />}

        {node.isFolder ? (
          <FolderClosed size={14} className="text-chrome-text-secondary shrink-0" />
        ) : node.favicon ? (
          <img src={node.favicon} alt="" className="w-3.5 h-3.5 shrink-0 rounded-sm" />
        ) : (
          <Globe size={14} className="text-chrome-text-secondary shrink-0" />
        )}

        <span className="text-xs text-chrome-text truncate flex-1">{node.title}</span>

        {node.id !== 'bookmarks-bar' && (
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(node.id) }}
            className="p-0.5 rounded hover:bg-chrome-active opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
            title="Delete"
          >
            <Trash2 size={11} className="text-chrome-text-secondary" />
          </button>
        )}
      </div>

      {node.isFolder && expanded && node.children?.map((child) => (
        <BookmarkTreeItem key={child.id} node={child} depth={depth + 1} onDelete={onDelete} />
      ))}
    </div>
  )
}
