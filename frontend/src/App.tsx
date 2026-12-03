import { useEffect, useRef, useCallback } from 'react'
import { Sparkles, Bot, Network, Database, Code2, Plug, Store, FileSearch, Server, Clock, Library, History, Download, Bookmark, Settings } from 'lucide-react'
import clsx from 'clsx'
import { useTabStore } from '@/stores/tabStore'
import { useBookmarkStore } from '@/stores/bookmarkStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useProfileStore } from '@/stores/profileStore'
import { useDownloadStore } from '@/stores/downloadStore'
import { useUIStore } from '@/stores/uiStore'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import TitleBar from '@/components/TitleBar'
import TabBar from '@/components/TabBar'
import NavigationControls from '@/components/NavigationControls'
import AddressBar from '@/components/AddressBar'
import BookmarksBar from '@/components/BookmarksBar'
import NewTabPage from '@/components/NewTabPage'
import Sidebar from '@/components/Sidebar'
import FindBar from '@/components/FindBar'
import ProfileSwitcher from '@/components/ProfileSwitcher'
import VoiceControlButton from '@/components/VoiceControlButton'
import { isWebFallbackMode } from '@/lib/webOrbitFallback'

export default function App() {
  const contentRef = useRef<HTMLDivElement>(null)
  const activeTab = useTabStore((s) => s.getActiveTab())
  const showBookmarksBar = useSettingsStore((s) => s.settings.showBookmarksBar)
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen)
  const sidebarPanel = useUIStore((s) => s.sidebarPanel)
  const togglePanel = useUIStore((s) => s.togglePanel)
  const findBarVisible = useUIStore((s) => s.findBarVisible)

  // Initialize all stores
  useEffect(() => {
    useTabStore.getState().init()
    useDownloadStore.getState().init()
    useBookmarkStore.getState().load()
    useSettingsStore.getState().load()
    useProfileStore.getState().load()
  }, [])

  // Register keyboard shortcuts
  useKeyboardShortcuts()

  // Report content area bounds to main process
  const reportBounds = useCallback(() => {
    const el = contentRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    window.orbit.contentBounds.update({
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    })
  }, [])

  useEffect(() => {
    const el = contentRef.current
    if (!el) return

    // Initial report
    reportBounds()

    // Observe resize
    const observer = new ResizeObserver(() => {
      reportBounds()
    })
    observer.observe(el)

    // Also report on window resize
    window.addEventListener('resize', reportBounds)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', reportBounds)
    }
  }, [reportBounds])

  // Re-report bounds when sidebar or bookmarks bar changes
  useEffect(() => {
    // Small delay to let the DOM update
    const timer = setTimeout(reportBounds, 50)
    return () => clearTimeout(timer)
  }, [isSidebarOpen, showBookmarksBar, reportBounds])

  const isNewTab = !activeTab?.url || activeTab.url === '' || activeTab.url === 'orbit://newtab'

  return (
    <div className="h-screen flex flex-col bg-chrome-bg text-chrome-text overflow-hidden">
      <TitleBar />
      <TabBar />

      {/* Navigation + Address Bar */}
      <div className="flex items-center px-2 py-1 gap-1 bg-chrome-bg border-b border-chrome-border">
        <NavigationControls />
        <AddressBar />
        <VoiceControlButton />
        <div className="flex items-center gap-0.5 no-drag shrink-0">
          <button
            onClick={() => togglePanel('ai')}
            title="Orbit AI Assistant (Ctrl+Shift+A)"
            className={clsx(
              'flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors',
              isSidebarOpen && sidebarPanel === 'ai'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-orbit-400'
            )}
          >
            <Sparkles size={14} />
            <span>AI</span>
          </button>
          <button
            onClick={() => togglePanel('companions')}
            title="AI Companions"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'companions'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Bot size={14} />
          </button>
          <button
            onClick={() => togglePanel('multi-agent')}
            title="Multi-Agent Orchestrator"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'multi-agent'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Network size={14} />
          </button>
          <button
            onClick={() => togglePanel('rag')}
            title="Knowledge Base (RAG)"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'rag'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Database size={14} />
          </button>
          <button
            onClick={() => togglePanel('coding')}
            title="Coding Sandbox"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'coding'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Code2 size={14} />
          </button>
          <button
            onClick={() => togglePanel('integrations')}
            title="Integrations"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'integrations'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Plug size={14} />
          </button>
          <button
            onClick={() => togglePanel('marketplace')}
            title="Marketplace & Teams"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'marketplace'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Store size={14} />
          </button>
          <button
            onClick={() => togglePanel('research')}
            title="Research & System Health"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'research'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <FileSearch size={14} />
          </button>
          <button
            onClick={() => togglePanel('mcp')}
            title="MCP Servers & Local Files"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'mcp'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Server size={14} />
          </button>
          <button
            onClick={() => togglePanel('routines')}
            title="Routines & Scheduled Automation"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'routines'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Clock size={14} />
          </button>
          <button
            onClick={() => togglePanel('library')}
            title="Library (Files, Projects, Skills, Meetings, Use Cases)"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'library'
                ? 'bg-orbit-600 text-white'
                : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <Library size={14} />
          </button>
          <button
            onClick={() => togglePanel('bookmarks')}
            title="Bookmarks"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'bookmarks' ? 'bg-chrome-active' : 'hover:bg-chrome-hover'
            )}
          >
            <Bookmark size={14} className="text-chrome-text-secondary" />
          </button>
          <button
            onClick={() => togglePanel('history')}
            title="History (Ctrl+H)"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'history' ? 'bg-chrome-active' : 'hover:bg-chrome-hover'
            )}
          >
            <History size={14} className="text-chrome-text-secondary" />
          </button>
          <button
            onClick={() => togglePanel('downloads')}
            title="Downloads (Ctrl+J)"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'downloads' ? 'bg-chrome-active' : 'hover:bg-chrome-hover'
            )}
          >
            <Download size={14} className="text-chrome-text-secondary" />
          </button>
          <button
            onClick={() => togglePanel('settings')}
            title="Settings"
            className={clsx(
              'p-1.5 rounded transition-colors',
              isSidebarOpen && sidebarPanel === 'settings' ? 'bg-chrome-active' : 'hover:bg-chrome-hover'
            )}
          >
            <Settings size={14} className="text-chrome-text-secondary" />
          </button>
        </div>
        <ProfileSwitcher />
      </div>

      {/* Bookmarks Bar */}
      {showBookmarksBar && <BookmarksBar />}

      {/* Content Area + Sidebar */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Content area where WebContentsView renders */}
        <div
          ref={contentRef}
          className="flex-1 relative bg-[#1a1a1a]"
        >
          {/* Show NewTabPage when active tab has no URL */}
          {isNewTab && <NewTabPage />}

          {/* Web mode preview when running outside Electron */}
          {!isNewTab && isWebFallbackMode() && activeTab?.url && (
            <div className="absolute inset-0 flex flex-col bg-[#141414]">
              <div className="h-8 px-3 flex items-center justify-between bg-chrome-surface border-b border-chrome-border text-xs text-chrome-text-secondary">
                <span className="truncate">Web Preview: {activeTab.url}</span>
                <a
                  href={activeTab.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-orbit-400 hover:underline shrink-0 ml-2"
                >
                  Open in New Tab ↗
                </a>
              </div>
              <iframe
                src={activeTab.url}
                title={activeTab.title || 'Clover Web Preview'}
                className="flex-1 w-full border-0 bg-white"
                sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
              />
            </div>
          )}

          {/* Find bar overlay */}
          {findBarVisible && <FindBar />}
        </div>

        {/* Sidebar */}
        {isSidebarOpen && <Sidebar />}
      </div>
    </div>
  )
}
