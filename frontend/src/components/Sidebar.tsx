import { X } from 'lucide-react'
import { useUIStore } from '@/stores/uiStore'
import HistoryPanel from '@/components/HistoryPanel'
import DownloadsPanel from '@/components/DownloadsPanel'
import BookmarksManager from '@/components/BookmarksManager'
import SettingsPage from '@/components/SettingsPage'
import AIAssistantPanel from '@/components/AIAssistantPanel'
import CompanionsPanel from '@/components/CompanionsPanel'
import MultiAgentPanel from '@/components/MultiAgentPanel'
import KnowledgeBasePanel from '@/components/KnowledgeBasePanel'
import CodingPanel from '@/components/CodingPanel'
import IntegrationsPanel from '@/components/IntegrationsPanel'
import MarketplaceCollabPanel from '@/components/MarketplaceCollabPanel'
import ResearchPanel from '@/components/ResearchPanel'
import MCPPanel from '@/components/MCPPanel'
import RoutinesPanel from '@/components/RoutinesPanel'
import LibraryPanel from '@/components/LibraryPanel'

const PANEL_TITLES: Record<string, string> = {
  ai: 'Automaten AI Assistant',
  companions: 'AI Companions',
  'multi-agent': 'Multi-Agent Orchestrator',
  rag: 'Knowledge Base (RAG)',
  coding: 'Coding Sandbox',
  integrations: 'Integrations',
  marketplace: 'Marketplace & Teams',
  research: 'Research & System',
  mcp: 'MCP Servers & Files',
  routines: 'Routines & Automation',
  library: 'Automaten Library',
  history: 'History',
  downloads: 'Downloads',
  bookmarks: 'Bookmarks',
  settings: 'Settings'
}

export default function Sidebar() {
  const sidebarPanel = useUIStore((s) => s.sidebarPanel)
  const closePanel = useUIStore((s) => s.closePanel)

  if (!sidebarPanel) return null

  return (
    <div className="fixed inset-0 z-40 w-full md:static md:w-[370px] md:my-1.5 md:mr-1.5 md:rounded-xl border border-[#E4E4EA] bg-white flex flex-col shrink-0 shadow-lg md:shadow-xs overflow-hidden">
      {/* Header */}
      <div className="h-11 flex items-center justify-between px-4 border-b border-[#E4E4EA] bg-white shrink-0">
        <h2 className="text-sm font-semibold text-[#111827]">
          {PANEL_TITLES[sidebarPanel] || sidebarPanel}
        </h2>
        <button
          onClick={closePanel}
          className="p-1.5 rounded-lg hover:bg-[#F4F4F6] transition-colors"
          title="Close"
        >
          <X size={14} className="text-[#6B7280]" />
        </button>
      </div>

      {/* Panel content */}
      <div className="flex-1 overflow-y-auto">
        {sidebarPanel === 'ai' && <AIAssistantPanel />}
        {sidebarPanel === 'companions' && <CompanionsPanel />}
        {sidebarPanel === 'multi-agent' && <MultiAgentPanel />}
        {sidebarPanel === 'rag' && <KnowledgeBasePanel />}
        {sidebarPanel === 'coding' && <CodingPanel />}
        {sidebarPanel === 'integrations' && <IntegrationsPanel />}
        {sidebarPanel === 'marketplace' && <MarketplaceCollabPanel />}
        {sidebarPanel === 'research' && <ResearchPanel />}
        {sidebarPanel === 'mcp' && <MCPPanel />}
        {sidebarPanel === 'routines' && <RoutinesPanel />}
        {sidebarPanel === 'library' && <LibraryPanel />}
        {sidebarPanel === 'history' && <HistoryPanel />}
        {sidebarPanel === 'downloads' && <DownloadsPanel />}
        {sidebarPanel === 'bookmarks' && <BookmarksManager />}
        {sidebarPanel === 'settings' && <SettingsPage />}
      </div>
    </div>
  )
}
