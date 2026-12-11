import { useEffect, useRef, useCallback, useState } from 'react'
import { Sparkles, Bot, Network, Database, Code2, Plug, Store, FileSearch, Server, Clock, Library, History, Download, Bookmark, Settings, User, LogOut, Bell, X, Plus, PanelLeft, AppWindow } from 'lucide-react'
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

const CURRENT_APP_VERSION = 'v0.1.23'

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
  const [leftRailOpen, setLeftRailOpen] = useState(false)
  const createTab = useTabStore((s) => s.createTab)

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
    if (authOpen || leftRailOpen || overlayOpen) {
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
  }, [authOpen, leftRailOpen, overlayOpen])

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
  }, [isSidebarOpen, showBookmarksBar, authOpen, leftRailOpen, overlayOpen, reportBounds])

  const isNewTab = !activeTab?.url || activeTab.url === '' || activeTab.url === 'orbit://newtab'

  const workspaceNav = [
    { id: 'ai' as const, label: 'AI Assistant', icon: Sparkles },
    { id: 'companions' as const, label: 'AI Companions', icon: Bot },
    { id: 'routines' as const, label: 'Routines', icon: Clock },
    { id: 'library' as const, label: 'Library', icon: Library },
  ]
  const toolsNav = [
    { id: 'multi-agent' as const, label: 'Multi-Agent', icon: Network },
    { id: 'rag' as const, label: 'Knowledge Base', icon: Database },
    { id: 'coding' as const, label: 'Coding Sandbox', icon: Code2 },
    { id: 'mcp' as const, label: 'MCP Servers', icon: Server },
    { id: 'integrations' as const, label: 'Integrations', icon: Plug },
    { id: 'marketplace' as const, label: 'Marketplace', icon: Store },
    { id: 'research' as const, label: 'Research', icon: FileSearch },
  ]
  const browserNav = [
    { id: 'bookmarks' as const, label: 'Bookmarks', icon: Bookmark },
    { id: 'history' as const, label: 'History', icon: History },
    { id: 'downloads' as const, label: 'Downloads', icon: Download },
  ]

  const renderLeftRailContent = () => (
    <div className="flex flex-col h-full bg-[#F4F4F6] text-[#111827] select-none">
      {/* Workspace Header + Primary + Button */}
      <div className="h-12 px-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-[#635BFF] text-white text-xs font-bold flex items-center justify-center shrink-0">
            A
          </div>
          <span className="text-sm font-semibold tracking-tight truncate">Automaten</span>
        </div>
        <button
          onClick={() => {
            createTab()
            setLeftRailOpen(false)
          }}
          title="New Tab (Ctrl+T)"
          className="w-7 h-7 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white flex items-center justify-center shadow-xs transition-colors shrink-0 cursor-pointer"
        >
          <Plus size={15} />
        </button>
      </div>

      {/* Categorized Nav Lists */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-4">
        <div className="space-y-0.5">
          {workspaceNav.map((item) => {
            const Icon = item.icon
            const active = isSidebarOpen && sidebarPanel === item.id
            return (
              <button
                key={item.id}
                onClick={() => {
                  togglePanel(item.id)
                  setLeftRailOpen(false)
                }}
                className={clsx(
                  'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-[#EEECFF] text-[#4338CA] font-semibold'
                    : 'text-[#4B5563] hover:bg-[#ECECF1] hover:text-[#111827]'
                )}
              >
                <Icon size={15} className={active ? 'text-[#635BFF]' : 'text-[#6B7280]'} />
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </div>

        <div>
          <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Tools
          </div>
          <div className="space-y-0.5">
            {toolsNav.map((item) => {
              const Icon = item.icon
              const active = isSidebarOpen && sidebarPanel === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    togglePanel(item.id)
                    setLeftRailOpen(false)
                  }}
                  className={clsx(
                    'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-[#EEECFF] text-[#4338CA] font-semibold'
                      : 'text-[#4B5563] hover:bg-[#ECECF1] hover:text-[#111827]'
                  )}
                >
                  <Icon size={15} className={active ? 'text-[#635BFF]' : 'text-[#6B7280]'} />
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Browser
          </div>
          <div className="space-y-0.5">
            {browserNav.map((item) => {
              const Icon = item.icon
              const active = isSidebarOpen && sidebarPanel === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    togglePanel(item.id)
                    setLeftRailOpen(false)
                  }}
                  className={clsx(
                    'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-[#EEECFF] text-[#4338CA] font-semibold'
                      : 'text-[#4B5563] hover:bg-[#ECECF1] hover:text-[#111827]'
                  )}
                >
                  <Icon size={15} className={active ? 'text-[#635BFF]' : 'text-[#6B7280]'} />
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom Utility + User Profile */}
      <div className="p-2.5 border-t border-[#E4E4EA] space-y-1.5 shrink-0">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              togglePanel('settings')
              setLeftRailOpen(false)
            }}
            className="flex-1 flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#4B5563] hover:bg-[#ECECF1] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <Settings size={14} />
            <span>Settings</span>
          </button>
          <button
            onClick={() => {
              window.orbit.window.newWindow()
              setLeftRailOpen(false)
            }}
            title="New Window (Ctrl+N)"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#ECECF1] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <AppWindow size={14} />
          </button>
        </div>

        {authUser ? (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-white border border-[#E4E4EA]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-[#635BFF] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {(authUser.name || authUser.email || 'U').slice(0, 2).toUpperCase()}
              </div>
              <span className="text-xs font-medium text-[#111827] truncate">
                {authUser.name || authUser.email}
              </span>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem('clover_auth_token')
                localStorage.removeItem('clover_auth_user')
                setAuthUser(null)
              }}
              title="Sign Out"
              className="p-1 rounded hover:bg-[#F4F4F6] text-[#6B7280] cursor-pointer"
            >
              <LogOut size={13} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              setAuthOpen(true)
              setLeftRailOpen(false)
            }}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#635BFF] hover:bg-[#5249F5] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <User size={13} />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </div>
  )

  return (
    <div
      className="h-screen flex flex-col bg-[#F4F4F6] text-[#111827] overflow-hidden"
      onDragOver={(e) => {
        if (
          e.dataTransfer.types.includes('Files') ||
          e.dataTransfer.types.includes('text/uri-list') ||
          e.dataTransfer.types.includes('text/plain')
        ) {
          e.preventDefault()
        }
      }}
      onDrop={(e) => {
        if (e.dataTransfer.types.includes('text/automaten-tab-id')) return
        const files = e.dataTransfer.files
        if (files && files.length > 0) {
          const f = files[0] as File & { path?: string }
          if (f.path) {
            e.preventDefault()
            createTab(`file://${f.path.replace(/\\/g, '/')}`)
            return
          }
        }
        const uri = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')
        if (uri && /^https?:\/\//i.test(uri.trim())) {
          e.preventDefault()
          createTab(uri.trim())
        }
      }}
    >
      <TitleBar />
      {updateInfo && (
        <div className="px-3 py-1.5 bg-[#EEECFF] border-b border-[#DCD8FF] flex items-center justify-between text-xs text-[#312E81] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Bell size={13} className="text-[#635BFF] shrink-0" />
            <span className="truncate">
              <strong>Automaten {updateInfo.version}</strong> is available!
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={updateInfo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-0.5 rounded-lg bg-[#635BFF] text-white hover:bg-[#5249F5] font-medium transition-colors"
            >
              Update
            </a>
            <button onClick={() => setUpdateInfo(null)} className="p-0.5 hover:bg-[#DCD8FF] rounded">
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Main Front-Style Workspace Row */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:block w-56 border-r border-[#E4E4EA] shrink-0">
          {renderLeftRailContent()}
        </aside>

        {/* Mobile Left Navigation Drawer */}
        {leftRailOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="w-64 h-full border-r border-[#E4E4EA] shadow-2xl">
              {renderLeftRailContent()}
            </div>
            <div
              className="flex-1 bg-black/30 backdrop-blur-xs"
              onClick={() => setLeftRailOpen(false)}
            />
          </div>
        )}

        {/* Center Rounded White Browser Card */}
        <div className="flex-1 min-w-0 m-1.5 rounded-xl bg-white border border-[#E4E4EA] shadow-xs flex flex-col overflow-hidden">
          <TabBar />

          {/* Top Search / Address Bar */}
          <div className="flex flex-wrap md:flex-nowrap items-center px-3 py-1.5 gap-2 bg-white border-b border-[#E4E4EA]">
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <button
                onClick={() => setLeftRailOpen((v) => !v)}
                title="Toggle Workspace Menu"
                className="lg:hidden p-1.5 rounded-lg hover:bg-[#F4F4F6] text-[#4B5563]"
              >
                <PanelLeft size={16} />
              </button>
              <NavigationControls />
              <AddressBar />
              <VoiceControlButton />
            </div>

            <div className="flex items-center gap-1.5 no-drag shrink-0">
              <button
                onClick={() => togglePanel('ai')}
                title="Automaten AI Assistant (Ctrl+Shift+A)"
                className={clsx(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 cursor-pointer',
                  isSidebarOpen && sidebarPanel === 'ai'
                    ? 'bg-[#635BFF] text-white shadow-xs'
                    : 'bg-[#EEECFF] hover:bg-[#DCD8FF] text-[#4338CA]'
                )}
              >
                <Sparkles size={13} />
                <span>AI</span>
              </button>
              <ProfileSwitcher />
            </div>
          </div>

          {/* Bookmarks Bar */}
          {showBookmarksBar && <BookmarksBar />}

          {/* Browser Viewport */}
          <div ref={contentRef} className="flex-1 relative bg-white">
            {isNewTab && <NewTabPage />}

            {!isNewTab && isWebFallbackMode() && activeTab?.url && (
              <WebReaderView url={activeTab.url} title={activeTab.title} />
            )}

            {findBarVisible && <FindBar />}
          </div>
        </div>

        {/* Right Docked Panel */}
        {isSidebarOpen && <Sidebar />}

        {/* Far-Right Narrow Icon Rail (like Front workspace) */}
        <aside className="hidden sm:flex w-11 flex-col items-center py-2.5 gap-1.5 bg-[#F4F4F6] border-l border-[#E4E4EA] shrink-0">
          {[
            { id: 'ai' as const, label: 'AI Assistant', icon: Sparkles },
            { id: 'companions' as const, label: 'Companions', icon: Bot },
            { id: 'routines' as const, label: 'Routines', icon: Clock },
            { id: 'coding' as const, label: 'Coding Sandbox', icon: Code2 },
            { id: 'rag' as const, label: 'Knowledge Base', icon: Database },
            { id: 'settings' as const, label: 'Settings', icon: Settings },
          ].map((tool) => {
            const Icon = tool.icon
            const active = isSidebarOpen && sidebarPanel === tool.id
            return (
              <button
                key={tool.id}
                onClick={() => togglePanel(tool.id)}
                title={tool.label}
                className={clsx(
                  'w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer',
                  active
                    ? 'bg-[#EEECFF] text-[#635BFF]'
                    : 'text-[#6B7280] hover:bg-[#ECECF1] hover:text-[#111827]'
                )}
              >
                <Icon size={16} />
              </button>
            )
          })}
        </aside>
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
