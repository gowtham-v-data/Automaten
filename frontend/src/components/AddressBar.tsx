import { useState, useRef, useEffect, useCallback } from 'react'
import { Lock, Globe, Star, StarOff } from 'lucide-react'
import clsx from 'clsx'
import { useTabStore } from '@/stores/tabStore'
import { useBookmarkStore } from '@/stores/bookmarkStore'
import { useUIStore } from '@/stores/uiStore'

export default function AddressBar() {
  const activeTab = useTabStore((s) => s.getActiveTab())
  const navigateTab = useTabStore((s) => s.navigateTab)
  const createTab = useTabStore((s) => s.createTab)
  const isUrlBookmarked = useBookmarkStore((s) => s.isUrlBookmarked)
  const createBookmark = useBookmarkStore((s) => s.createBookmark)
  const addressBarFocused = useUIStore((s) => s.addressBarFocused)
  const setAddressBarFocused = useUIStore((s) => s.setAddressBarFocused)

  const [urlInput, setUrlInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Sync input with active tab URL
  useEffect(() => {
    if (!addressBarFocused && activeTab) {
      setUrlInput(activeTab.url || '')
    }
  }, [activeTab?.url, activeTab?.id, addressBarFocused])

  // Focus input when addressBarFocused changes
  useEffect(() => {
    if (addressBarFocused && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [addressBarFocused])

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      if (!urlInput.trim()) return
      if (activeTab) {
        navigateTab(activeTab.id, urlInput.trim())
      } else {
        createTab(urlInput.trim())
      }
      inputRef.current?.blur()
    },
    [activeTab, urlInput, navigateTab, createTab]
  )

  const handleFocus = useCallback(() => {
    setAddressBarFocused(true)
    // Select all on focus
    setTimeout(() => inputRef.current?.select(), 0)
  }, [setAddressBarFocused])

  const handleBlur = useCallback(() => {
    setAddressBarFocused(false)
    // Reset to current URL
    if (activeTab) setUrlInput(activeTab.url || '')
  }, [activeTab, setAddressBarFocused])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        inputRef.current?.blur()
      }
    },
    []
  )

  const handleBookmarkToggle = useCallback(() => {
    if (!activeTab?.url) return
    if (isUrlBookmarked(activeTab.url)) {
      // Already bookmarked — could remove, for now just notify
    } else {
      createBookmark({ title: activeTab.title, url: activeTab.url })
    }
  }, [activeTab, isUrlBookmarked, createBookmark])

  const isSecure = activeTab?.url?.startsWith('https://')
  const bookmarked = activeTab?.url ? isUrlBookmarked(activeTab.url) : false

  return (
    <form onSubmit={handleSubmit} className="flex-1 flex items-center">
      <div
        className={clsx(
          'flex-1 flex items-center h-8 rounded-full px-3 gap-2 transition-all',
          'bg-chrome-surface border',
          addressBarFocused
            ? 'border-orbit-500 ring-1 ring-orbit-500/30'
            : 'border-transparent hover:bg-chrome-hover'
        )}
      >
        {/* Security indicator */}
        <span className="shrink-0">
          {isSecure ? (
            <Lock size={13} className="text-chrome-text-secondary" />
          ) : (
            <Globe size={13} className="text-chrome-text-secondary" />
          )}
        </span>

        {/* URL input */}
        <input
          ref={inputRef}
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder="Search or enter URL"
          className="flex-1 bg-transparent text-sm text-chrome-text outline-none placeholder:text-chrome-text-secondary"
          spellCheck={false}
          autoComplete="off"
        />

        {/* Bookmark toggle */}
        {activeTab?.url && (
          <button
            type="button"
            onClick={handleBookmarkToggle}
            className="shrink-0 p-0.5 rounded hover:bg-chrome-hover transition-colors"
            title={bookmarked ? 'Remove bookmark' : 'Bookmark this page'}
          >
            {bookmarked ? (
              <Star size={14} className="text-orbit-400 fill-orbit-400" />
            ) : (
              <StarOff size={14} className="text-chrome-text-secondary" />
            )}
          </button>
        )}
      </div>
    </form>
  )
}
