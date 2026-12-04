import { FolderClosed, Globe } from 'lucide-react'
import { useBookmarkStore } from '@/stores/bookmarkStore'
import { useTabStore } from '@/stores/tabStore'

export default function BookmarksBar() {
  const barItems = useBookmarkStore((s) => s.barItems)
  const activeTab = useTabStore((s) => s.getActiveTab())
  const navigateTab = useTabStore((s) => s.navigateTab)

  const handleClick = (url: string | null) => {
    if (!url || !activeTab) return
    navigateTab(activeTab.id, url)
  }

  return (
    <div className="h-7 hidden sm:flex items-center px-2 gap-1 bg-chrome-bg border-b border-chrome-border overflow-x-auto no-scrollbar shrink-0">
      {barItems.length === 0 ? (
        <span className="text-xs text-chrome-text-secondary">
          Add bookmarks to the bookmarks bar
        </span>
      ) : (
        barItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleClick(item.url)}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-chrome-hover transition-colors max-w-[180px] shrink-0"
            title={item.url || item.title}
          >
            {item.isFolder ? (
              <FolderClosed size={12} className="text-chrome-text-secondary shrink-0" />
            ) : item.favicon ? (
              <img src={item.favicon} alt="" className="w-3 h-3 shrink-0" />
            ) : (
              <Globe size={12} className="text-chrome-text-secondary shrink-0" />
            )}
            <span className="text-xs truncate text-chrome-text">{item.title}</span>
          </button>
        ))
      )}
    </div>
  )
}
