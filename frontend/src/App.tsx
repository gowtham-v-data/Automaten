import { useEffect, useRef, useCallback, useState } from 'react'
import { Sparkles, Bot, Network, Database, Code2, Plug, Store, FileSearch, Server, Clock, Library, History, Download, Bookmark, Settings, User, LogOut, Bell, X, MoreVertical, AppWindow } from 'lucide-react'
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
import RoamingToyBuddy from '@/components/RoamingToyBuddy'
import { isWebFallbackMode } from '@/lib/webOrbitFallback'
import { API_BASE } from '@/lib/api'

const CURRENT_APP_VERSION = 'v0.1.15'

function isNewerVersion(latestTag: string, currentTag: string): boolean {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('.')
      .map((n) => parseInt(n, 10) || 0)
  const a = parse(latestTag)
  const b = parse(currentTag)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const av = a[i] || 0
    const bv = b[i] || 0
    if (av > bv) return true
    if (av < bv) return false
  }
  return false
}

export default function App() {
  const contentRef = useRef<HTMLDivElement>(null)
  const activeTab = useTabStore((s) => s.getActiveTab())
  const showBookmarksBar = useSettingsStore((s) => s.settings.showBookmarksBar)
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen)
  const sidebarPanel = useUIStore((s) => s.sidebarPanel)
  const togglePanel = useUIStore((s) => s.togglePanel)
  const findBarVisible = useUIStore((s) => s.findBarVisible)
  const overlayOpen = useUIStore((s) => s.overlayOpen)

  const [authOpen, setAuthOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('desktopAuth') === '1'
    }
    return false
  })
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem('clover_auth_user')
      return raw ? (JSON.parse(raw) as AuthUser) : null
    } catch {
      return null
    }
  })
  const [updateInfo, setUpdateInfo] = useState<{ version: string; url: string } | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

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
    fetch('https://api.github.com/repos/gowtham-v-data/Automaten/releases/latest')
      .then((r) => (r.ok ? r.json() : null))
      .then((rel) => {
        if (rel?.tag_name && isNewerVersion(rel.tag_name, CURRENT_APP_VERSION)) {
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

  // Report content area bounds to main process (hide WebContentsView when modal/menu overlay is open)
  const reportBounds = useCallback(() => {
    if (authOpen || menuOpen || overlayOpen) {
      window.orbit.contentBounds.update({ x: 0, y: 0, width: 0, height: 0 })
      return
    }
    const el = contentRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    window.orbit.contentBounds.update({
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    })
  }, [authOpen, menuOpen, overlayOpen])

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

  // Re-report bounds when sidebar, bookmarks bar, or overlays change
  useEffect(() => {
    reportBounds()
    const timer = setTimeout(reportBounds, 50)
    return () => clearTimeout(timer)
  }, [isSidebarOpen, showBookmarksBar, authOpen, menuOpen, overlayOpen, reportBounds])

  const isNewTab = !activeTab?.url || activeTab.url === '' || activeTab.url === 'orbit://newtab'

  return (
    <div className="h-screen flex flex-col bg-chrome-bg text-chrome-text overflow-hidden">
      <TitleBar />
      {updateInfo && (
        <div className="px-3 py-1.5 bg-[#FAF5EC] border-b border-[#E5DACB] flex items-center justify-between text-xs text-[#6B4C2B] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell size={13} className="text-[#9C7448] shrink-0" />
            <span className="truncate">
              <strong>Automaten {updateInfo.version}</strong> is available!
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={updateInfo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-0.5 rounded bg-[#9C7448] text-white hover:bg-[#856038] font-medium transition-colors"
            >
              Update
            </a>
            <button onClick={() => setUpdateInfo(null)} className="p-0.5 hover:bg-[#EFE3D0] rounded">
              <X size={13} />
            </button>
          </div>
        </div>
      )}
      <TabBar />

      {/* Navigation + Address Bar (Modern sleek top layout, mobile responsive) */}
      <div className="flex flex-wrap md:flex-nowrap items-center px-3 py-1.5 gap-2 bg-white border-b border-slate-200 shadow-xs">
        <div className="flex items-center gap-1.5 flex-1 min-w-[240px]">
          <NavigationControls />
          <AddressBar />
          <VoiceControlButton />
        </div>
        <div className="flex items-center gap-1.5 no-drag shrink-0 relative">
          <button
            onClick={() => togglePanel('ai')}
            title="Automaten AI Assistant (Ctrl+Shift+A)"
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
              isSidebarOpen && sidebarPanel === 'ai'
                ? 'bg-[#9C7448] text-white shadow-sm'
                : 'bg-[#FAF5EC] hover:bg-[#F2EAE0] text-[#856038] border border-[#E5DACB]'
            )}
          >
            <Sparkles size={13} />
            <span>AI</span>
          </button>
          <button
            onClick={() => togglePanel('companions')}
            title="AI Companions"
            className={clsx(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
              isSidebarOpen && sidebarPanel === 'companions'
                ? 'bg-[#9C7448] text-white shadow-sm'
                : 'hover:bg-[#FAF5EC] text-[#6B5E50]'
            )}
          >
            <Bot size={13} />
            <span className="hidden lg:inline">Companions</span>
          </button>
          <button
            onClick={() => togglePanel('routines')}
            title="Routines & Scheduled Automation"
            className={clsx(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
              isSidebarOpen && sidebarPanel === 'routines'
                ? 'bg-[#9C7448] text-white shadow-sm'
                : 'hover:bg-[#FAF5EC] text-[#6B5E50]'
            )}
          >
            <Clock size={13} />
            <span className="hidden lg:inline">Routines</span>
          </button>
          <button
            onClick={() => togglePanel('library')}
            title="Library"
            className={clsx(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200',
              isSidebarOpen && sidebarPanel === 'library'
                ? 'bg-[#9C7448] text-white shadow-sm'
                : 'hover:bg-[#FAF5EC] text-[#6B5E50]'
            )}
          >
            <Library size={13} />
            <span className="hidden lg:inline">Library</span>
          </button>

          {/* Menu Bar Dropdown */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            title="More tools & settings"
            className={clsx(
              'p-1.5 rounded transition-colors',
              menuOpen ? 'bg-chrome-active text-chrome-text' : 'hover:bg-chrome-hover text-chrome-text-secondary'
            )}
          >
            <MoreVertical size={15} />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-9 z-50 w-56 rounded-xl bg-white border border-chrome-border shadow-xl py-1.5 text-xs text-chrome-text">
                {[
                  { id: 'multi-agent' as const, label: 'Multi-Agent Orchestrator', icon: Network },
                  { id: 'rag' as const, label: 'Knowledge Base (RAG)', icon: Database },
                  { id: 'coding' as const, label: 'Coding Sandbox', icon: Code2 },
                  { id: 'integrations' as const, label: 'Integrations', icon: Plug },
                  { id: 'marketplace' as const, label: 'Marketplace & Teams', icon: Store },
                  { id: 'research' as const, label: 'Research & System', icon: FileSearch },
                  { id: 'mcp' as const, label: 'MCP Servers & Files', icon: Server },
                  { id: 'bookmarks' as const, label: 'Bookmarks', icon: Bookmark },
                  { id: 'history' as const, label: 'History (Ctrl+H)', icon: History },
                  { id: 'downloads' as const, label: 'Downloads (Ctrl+J)', icon: Download },
                  { id: 'settings' as const, label: 'Settings', icon: Settings },
                ].map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        togglePanel(item.id)
                        setMenuOpen(false)
                      }}
                      className={clsx(
                        'w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-chrome-hover transition-colors',
                        isSidebarOpen && sidebarPanel === item.id && 'bg-[#FAF5EC] text-[#856038] font-medium'
                      )}
                    >
                      <Icon size={14} className="shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
                <div className="my-1 border-t border-chrome-border" />
                <button
                  onClick={() => {
                    window.orbit.window.newWindow()
                    setMenuOpen(false)
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-chrome-hover transition-colors"
                >
                  <AppWindow size={14} className="shrink-0" />
                  <span>New Window (Ctrl+N)</span>
                </button>
              </div>
            </>
          )}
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

      {/* Live Roaming Toy Buddy Stage across bottom of browser */}
      <RoamingToyBuddy />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(user, token) => {
          localStorage.setItem('clover_auth_token', token)
          localStorage.setItem('clover_auth_user', JSON.stringify(user))
          setAuthUser(user)
          if (new URLSearchParams(window.location.search).get('desktopAuth') === '1') {
            window.location.hash = `#clover_auth=${encodeURIComponent(JSON.stringify({ user, token }))}`
          }
        }}
      />
    </div>
  )
}
