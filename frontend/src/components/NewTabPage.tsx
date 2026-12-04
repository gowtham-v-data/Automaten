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
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-chrome-bg via-[#1a1a2e] to-[#16162a] p-8">
      {/* Logo */}
      <div className="mb-10">
        <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-orbit-500 text-center">
          🍀 Clover
        </h1>
        <p className="text-sm text-chrome-text-secondary text-center mt-1">
          AI-Powered Browser
        </p>
        {isWebFallbackMode() && (
          <div className="mt-3 flex justify-center">
            <a
              href="https://github.com/gowtham-v-data/Clover/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-xs transition-colors"
            >
              <Download size={13} />
              Download Clover Desktop (.exe)
            </a>
          </div>
        )}
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="w-full max-w-[580px] mb-10">
        <div className="flex items-center h-11 bg-chrome-surface rounded-full px-4 gap-3 border border-chrome-border hover:border-chrome-text-secondary focus-within:border-orbit-500 transition-colors shadow-lg">
          <Search size={18} className="text-chrome-text-secondary shrink-0" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search the web or enter a URL"
            className="flex-1 bg-transparent text-sm text-chrome-text outline-none placeholder:text-chrome-text-secondary"
            autoFocus
            spellCheck={false}
          />
        </div>
      </form>

      {/* Quick shortcuts */}
      <div className="grid grid-cols-6 gap-4 max-w-[480px]">
        {SHORTCUTS.map((shortcut) => {
          const Icon = shortcut.icon
          return (
            <button
              key={shortcut.name}
              onClick={() => handleShortcut(shortcut.url)}
              className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/5 transition-colors group"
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
      <div className="absolute bottom-4">
        <span className="text-xs text-chrome-text-secondary/50">Project Orbit v0.1.0</span>
      </div>
    </div>
  )
}
