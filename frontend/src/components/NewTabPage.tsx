import { useState, useCallback } from 'react'
import { Search, Globe, Github, Mail, BookOpen, MessageCircle, Download } from 'lucide-react'
import { useTabStore } from '@/stores/tabStore'
import { isWebFallbackMode } from '@/lib/webOrbitFallback'

const SHORTCUTS = [
  { name: 'Google', url: 'https://www.google.com', icon: Search, color: 'bg-blue-500' },
  { name: 'YouTube', url: 'https://www.youtube.com', icon: Globe, color: 'bg-red-500' },
  { name: 'GitHub', url: 'https://github.com', icon: Github, color: 'bg-gray-700' },
  { name: 'Gmail', url: 'https://mail.google.com', icon: Mail, color: 'bg-red-400' },
  { name: 'Wikipedia', url: 'https://www.wikipedia.org', icon: BookOpen, color: 'bg-gray-600' },
  { name: 'Reddit', url: 'https://www.reddit.com', icon: MessageCircle, color: 'bg-orange-500' },
]

export default function NewTabPage() {
  const [searchInput, setSearchInput] = useState('')
  const activeTab = useTabStore((s) => s.getActiveTab())
  const navigateTab = useTabStore((s) => s.navigateTab)
  const createTab = useTabStore((s) => s.createTab)

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      if (!searchInput.trim()) return
      if (activeTab) {
        navigateTab(activeTab.id, searchInput.trim())
      } else {
        createTab(searchInput.trim())
      }
    },
    [searchInput, activeTab, navigateTab, createTab]
  )

  const handleShortcut = useCallback(
    (url: string) => {
      if (activeTab) {
        navigateTab(activeTab.id, url)
      } else {
        createTab(url)
      }
    },
    [activeTab, navigateTab, createTab]
  )

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white p-4 sm:p-8 overflow-y-auto font-sans">
      {/* Logo */}
      <div className="mb-6 sm:mb-10 text-center">
        <div className="inline-flex items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#635BFF] text-white flex items-center justify-center font-bold text-lg shadow-sm shadow-[#635BFF]/25">
            A
          </div>
          <span className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Automaten
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#6B7280] text-center mt-2">
          AI-Powered Agentic Browser
        </p>
        {isWebFallbackMode() && (
          <div className="mt-3 flex justify-center">
            <a
              href="https://github.com/gowtham-v-data/Automaten/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EEECFF] border border-[#DCD8FF] text-[#4338CA] hover:bg-[#E0DCFF] text-xs font-medium transition-colors shadow-xs"
            >
              <Download size={13} />
              Download Automaten Desktop (.exe)
            </a>
          </div>
        )}
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="w-full max-w-[580px] mb-8 sm:mb-10">
        <div className="flex items-center h-11 bg-[#F4F4F6] rounded-full px-4 gap-3 border border-[#E4E4EA] hover:border-[#635BFF]/50 focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-2 focus-within:ring-[#EEECFF] transition-all shadow-xs">
          <Search size={18} className="text-[#6B7280] shrink-0" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search the web or enter a URL"
            className="flex-1 bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#6B7280]/80 min-w-0"
            autoFocus
            spellCheck={false}
          />
        </div>
      </form>

      {/* Quick shortcuts */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4 w-full max-w-[480px]">
        {SHORTCUTS.map((shortcut) => {
          const Icon = shortcut.icon
          return (
            <button
              key={shortcut.name}
              onClick={() => handleShortcut(shortcut.url)}
              className="flex flex-col items-center gap-2 p-2.5 sm:p-3 rounded-xl hover:bg-slate-100 transition-colors group"
              title={shortcut.url}
            >
              <div
                className={`w-10 h-10 rounded-full ${shortcut.color} flex items-center justify-center group-hover:scale-110 transition-transform`}
              >
                <Icon size={18} className="text-white" />
              </div>
              <span className="text-xs text-chrome-text-secondary group-hover:text-chrome-text transition-colors">
                {shortcut.name}
              </span>
            </button>
          )
        })}
      </div>

      {/* Footer */}
      <div className="mt-8 sm:absolute sm:bottom-4">
        <span className="text-xs text-[#6B7280]">Automaten v0.1.24</span>
      </div>
    </div>
  )
}
