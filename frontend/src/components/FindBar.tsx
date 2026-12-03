import { useState, useRef, useEffect } from 'react'
import { X, ChevronUp, ChevronDown } from 'lucide-react'
import { useUIStore } from '@/stores/uiStore'
import { useTabStore } from '@/stores/tabStore'

export default function FindBar() {
  const [query, setQuery] = useState('')
  const [matchInfo, setMatchInfo] = useState('')
  const toggleFindBar = useUIStore((s) => s.toggleFindBar)
  const activeTabId = useTabStore((s) => s.activeTabId)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!activeTabId) return
    // Basic find-in-page - would call window.orbit IPC if available
    // For now, this is a UI placeholder
  }, [query, activeTabId])

  const handleClose = () => {
    setQuery('')
    toggleFindBar()
  }

  return (
    <div className="absolute top-2 right-4 z-50 flex items-center gap-2 bg-chrome-surface border border-chrome-border rounded-lg shadow-xl px-3 py-2">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Find in page..."
        className="w-48 bg-transparent text-xs text-chrome-text outline-none placeholder:text-chrome-text-secondary"
        onKeyDown={(e) => {
          if (e.key === 'Escape') handleClose()
          if (e.key === 'Enter') {
            // Find next
          }
        }}
      />

      {matchInfo && (
        <span className="text-xs text-chrome-text-secondary">{matchInfo}</span>
      )}

      <button
        className="p-1 rounded hover:bg-chrome-hover transition-colors"
        title="Previous match"
      >
        <ChevronUp size={14} className="text-chrome-text-secondary" />
      </button>

      <button
        className="p-1 rounded hover:bg-chrome-hover transition-colors"
        title="Next match"
      >
        <ChevronDown size={14} className="text-chrome-text-secondary" />
      </button>

      <button
        onClick={handleClose}
        className="p-1 rounded hover:bg-chrome-hover transition-colors"
        title="Close (Esc)"
      >
        <X size={14} className="text-chrome-text-secondary" />
      </button>
    </div>
  )
}
