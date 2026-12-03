import { useEffect, useMemo } from 'react'
import { Search, Trash2, Globe, Clock } from 'lucide-react'
import { useHistoryStore } from '@/stores/historyStore'
import { useTabStore } from '@/stores/tabStore'

export default function HistoryPanel() {
  const entries = useHistoryStore((s) => s.entries)
  const searchQuery = useHistoryStore((s) => s.searchQuery)
  const loaded = useHistoryStore((s) => s.loaded)
  const load = useHistoryStore((s) => s.load)
  const search = useHistoryStore((s) => s.search)
  const deleteEntry = useHistoryStore((s) => s.deleteEntry)
  const clearAll = useHistoryStore((s) => s.clearAll)
  const activeTab = useTabStore((s) => s.getActiveTab())
  const navigateTab = useTabStore((s) => s.navigateTab)

  useEffect(() => {
    if (!loaded) load()
  }, [loaded, load])

  const groupedEntries = useMemo(() => {
    const groups: { label: string; entries: typeof entries }[] = []
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const yesterday = today - 86400000
    const lastWeek = today - 7 * 86400000

    const todayEntries = entries.filter((e) => e.visitedAt >= today)
    const yesterdayEntries = entries.filter((e) => e.visitedAt >= yesterday && e.visitedAt < today)
    const weekEntries = entries.filter((e) => e.visitedAt >= lastWeek && e.visitedAt < yesterday)
    const olderEntries = entries.filter((e) => e.visitedAt < lastWeek)

    if (todayEntries.length) groups.push({ label: 'Today', entries: todayEntries })
    if (yesterdayEntries.length) groups.push({ label: 'Yesterday', entries: yesterdayEntries })
    if (weekEntries.length) groups.push({ label: 'Last 7 days', entries: weekEntries })
    if (olderEntries.length) groups.push({ label: 'Older', entries: olderEntries })

    return groups
  }, [entries])

  const handleClick = (url: string) => {
    if (activeTab) navigateTab(activeTab.id, url)
  }

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="p-3">
        <div className="flex items-center h-8 bg-chrome-surface rounded px-2 gap-2">
          <Search size={13} className="text-chrome-text-secondary shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => search(e.target.value)}
            placeholder="Search history..."
            className="flex-1 bg-transparent text-xs text-chrome-text outline-none placeholder:text-chrome-text-secondary"
          />
        </div>
      </div>

      {/* Entries */}
      <div className="flex-1 overflow-y-auto">
        {groupedEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-chrome-text-secondary">
            <Clock size={32} className="mb-2 opacity-50" />
            <p className="text-sm">No history yet</p>
          </div>
        ) : (
          groupedEntries.map((group) => (
            <div key={group.label}>
              <div className="px-4 py-2 text-xs font-medium text-chrome-text-secondary uppercase tracking-wider">
                {group.label}
              </div>
              {group.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-2 px-4 py-2 hover:bg-chrome-hover cursor-pointer group"
                  onClick={() => handleClick(entry.url)}
                >
                  {entry.favicon ? (
                    <img src={entry.favicon} alt="" className="w-4 h-4 shrink-0 rounded-sm" />
                  ) : (
                    <Globe size={14} className="text-chrome-text-secondary shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-chrome-text truncate">{entry.title}</p>
                    <p className="text-xs text-chrome-text-secondary truncate">{entry.url}</p>
                  </div>
                  <span className="text-xs text-chrome-text-secondary shrink-0">
                    {formatTime(entry.visitedAt)}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteEntry(entry.id) }}
                    className="p-1 rounded hover:bg-chrome-active opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    title="Delete"
                  >
                    <Trash2 size={12} className="text-chrome-text-secondary" />
                  </button>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Clear all */}
      {entries.length > 0 && (
        <div className="p-3 border-t border-chrome-border">
          <button
            onClick={clearAll}
            className="w-full text-xs text-red-400 hover:text-red-300 py-1.5 rounded hover:bg-chrome-hover transition-colors"
          >
            Clear all history
          </button>
        </div>
      )}
    </div>
  )
}
