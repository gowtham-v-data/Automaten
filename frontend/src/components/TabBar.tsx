import { Plus } from 'lucide-react'
import { useTabStore } from '@/stores/tabStore'
import Tab from '@/components/Tab'

export default function TabBar() {
  const tabs = useTabStore((s) => s.tabs)
  const createTab = useTabStore((s) => s.createTab)

  const sortedTabs = [...tabs].sort((a, b) => {
    // Pinned tabs first
    if (a.isPinned && !b.isPinned) return -1
    if (!a.isPinned && b.isPinned) return 1
    return a.order - b.order
  })

  return (
    <div className="h-9 flex items-end bg-[#F4F4F6]/80 border-b border-[#E4E4EA] px-2 shrink-0 overflow-hidden">
      {/* Tabs */}
      <div className="flex items-end flex-1 overflow-x-auto scrollbar-hide">
        {sortedTabs.map((tab) => (
          <Tab key={tab.id} tab={tab} />
        ))}
      </div>

      {/* New tab button */}
      <button
        onClick={() => createTab()}
        className="h-7 w-7 flex items-center justify-center rounded-full mb-0.5 hover:bg-chrome-hover transition-colors shrink-0 ml-1"
        title="New tab (Ctrl+T)"
      >
        <Plus size={14} className="text-chrome-text-secondary" />
      </button>
    </div>
  )
}
