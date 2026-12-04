import { useEffect, useRef, useCallback, useState } from 'react'
import { Sparkles, Bot, Network, Database, Code2, Plug, Store, FileSearch, Server, Clock, Library, History, Download, Bookmark, Settings, User, LogOut, Bell, X } from 'lucide-react'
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
import WebReaderView from '@/components/WebReaderView'
import AuthModal, { type AuthUser } from '@/components/AuthModal'
import { isWebFallbackMode } from '@/lib/webOrbitFallback'
import { API_BASE } from '@/lib/api'

const CURRENT_APP_VERSION = 'v0.1.2'

export default function App() {
  const contentRef = useRef<HTMLDivElement>(null)
  const activeTab = useTabStore((s) => s.getActiveTab())
  const showBookmarksBar = useSettingsStore((s) => s.settings.showBookmarksBar)
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen)
  const sidebarPanel = useUIStore((s) => s.sidebarPanel)
  const togglePanel = useUIStore((s) => s.togglePanel)
  const findBarVisible = useUIStore((s) => s.findBarVisible)

  const [authOpen, setAuthOpen] = useState(false)
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem('clover_auth_user')
      return raw ? (JSON.parse(raw) as AuthUser) : null
    } catch {
      return null
    }
  })
  const [updateInfo, setUpdateInfo] = useState<{ version: string; url: string } | null>(null)

  // Check for app updates on GitHub Releases + validate saved auth token
  useEffect(() => {
    const token = localStorage.getItem('clover_auth_token')
    if (token) {
      fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.user) {
            setAuthUser(d.user)
            localStorage.setItem('clover_auth_user', JSON.stringify(d.user))
          }
        })
        .catch(() => {})
    }
    fetch('https://api.github.com/repos/gowtham-v-data/Clover/releases/latest')
      .then((r) => (r.ok ? r.json() : null))
      .then((rel) => {
        if (rel?.tag_name && rel.tag_name !== CURRENT_APP_VERSION) {
          setUpdateInfo({ version: rel.tag_name, url: rel.html_url })
        }
      })
      .catch(() => {})
  }, [])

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
      {updateInfo && (
        <div className="px-3 py-1.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between text-xs text-emerald-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell size={13} className="text-emerald-600 shrink-0" />
            <span className="truncate">
              <strong>Clover {updateInfo.version}</strong> is available!
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={updateInfo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-0.5 rounded bg-emerald-600 text-white hover:bg-emerald-700 font-medium"
            >
              Update
            </a>
            <button onClick={() => setUpdateInfo(null)} className="p-0.5 hover:bg-emerald-100 rounded">
              <X size={13} />
            </button>
          </div>
        </div>
      )}
      <TabBar />

      {/* Navigation + Address Bar (mobile responsive) */}
      <div className="flex flex-wrap md:flex-nowrap items-center px-2 py-1 gap-1.5 bg-chrome-bg border-b border-chrome-border">
        <div className="flex items-center gap-1 flex-1 min-w-[240px]">
          <NavigationControls />
          <AddressBar />
          <VoiceControlButton />
        </div>
        <div className="flex items-center gap-0.5 no-drag overflow-x-auto no-scrollbar max-w-full shrink-0">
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
        {authUser ? (
          <div className="flex items-center gap-1 pl-1">
            <span className="hidden sm:inline text-xs font-medium text-emerald-700 max-w-[90px] truncate">
              {authUser.name}
            </span>
            <button
              onClick={() => {
                localStorage.removeItem('clover_auth_token')
                localStorage.removeItem('clover_auth_user')
                setAuthUser(null)
              }}
              title="Sign Out"
              className="p-1.5 rounded hover:bg-chrome-hover text-chrome-text-secondary"
            >
              <LogOut size={13} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAuthOpen(true)}
            className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shrink-0"
          >
            <User size={12} />
            <span className="hidden sm:inline">Sign In</span>
          </button>
        )}
      </div>

      {/* Bookmarks Bar */}
      {showBookmarksBar && <BookmarksBar />}

      {/* Content Area + Sidebar */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Content area where WebContentsView renders */}
        <div
          ref={contentRef}
          className="flex-1 relative bg-white"
        >
          {/* Show NewTabPage when active tab has no URL */}
          {isNewTab && <NewTabPage />}

          {/* Web mode reader/preview when running outside Electron */}
          {!isNewTab && isWebFallbackMode() && activeTab?.url && (
            <WebReaderView url={activeTab.url} title={activeTab.title} />
          )}

          {/* Find bar overlay */}
          {findBarVisible && <FindBar />}
        </div>

        {/* Sidebar */}
        {isSidebarOpen && <Sidebar />}
      </div>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(user, token) => {
          localStorage.setItem('clover_auth_token', token)
          localStorage.setItem('clover_auth_user', JSON.stringify(user))
          setAuthUser(user)
        }}
      />
    </div>
  )
}
