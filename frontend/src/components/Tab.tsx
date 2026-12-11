import { useState, useCallback } from 'react'
import { X, Loader2, Globe, VolumeX, Volume2 } from 'lucide-react'
import clsx from 'clsx'
import { useTabStore } from '@/stores/tabStore'
import type { TabInfo } from '@shared/types'

interface TabProps {
  tab: TabInfo
}

export default function Tab({ tab }: TabProps) {
  const [showClose, setShowClose] = useState(false)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const activateTab = useTabStore((s) => s.activateTab)
  const closeTab = useTabStore((s) => s.closeTab)
  const pinTab = useTabStore((s) => s.pinTab)
  const unpinTab = useTabStore((s) => s.unpinTab)
  const muteTab = useTabStore((s) => s.muteTab)
  const unmuteTab = useTabStore((s) => s.unmuteTab)
  const duplicateTab = useTabStore((s) => s.duplicateTab)
  const reorderTabs = useTabStore((s) => s.reorderTabs)

  const handleClick = useCallback(() => {
    activateTab(tab.id)
  }, [tab.id, activateTab])

  const handleMiddleClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 1) {
        e.preventDefault()
        closeTab(tab.id)
      }
    },
    [tab.id, closeTab]
  )

  const handleClose = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      closeTab(tab.id)
    },
    [tab.id, closeTab]
  )

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }, [])

  const closeContextMenu = useCallback(() => setContextMenu(null), [])

  // Favicon component
  const FaviconDisplay = () => {
    if (tab.isLoading) {
      return <Loader2 size={14} className="animate-spin text-orbit-400 shrink-0" />
    }
    if (tab.favicon) {
      return (
        <img
          src={tab.favicon}
          alt=""
          className="w-4 h-4 shrink-0 rounded-sm"
          onError={(e) => {
            ;(e.target as HTMLImageElement).style.display = 'none'
          }}
        />
      )
    }
    return <Globe size={14} className="text-chrome-text-secondary shrink-0" />
  }

  if (tab.isPinned) {
    return (
      <button
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('text/automaten-tab-id', tab.id)
          e.dataTransfer.effectAllowed = 'move'
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('text/automaten-tab-id')) {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'move'
          }
        }}
        onDrop={(e) => {
          const sourceId = e.dataTransfer.getData('text/automaten-tab-id')
          if (sourceId && sourceId !== tab.id) {
            e.preventDefault()
            reorderTabs(sourceId, tab.id)
          }
        }}
        onClick={handleClick}
        onMouseDown={handleMiddleClick}
        onContextMenu={handleContextMenu}
        className={clsx(
          'h-8 w-9 flex items-center justify-center rounded-t-lg transition-colors shrink-0',
          tab.isActive ? 'bg-chrome-surface' : 'bg-transparent hover:bg-chrome-hover'
        )}
        title={tab.title || 'New Tab'}
      >
        <FaviconDisplay />
        {tab.isMuted && (
          <VolumeX size={10} className="absolute bottom-1 right-1 text-chrome-text-secondary" />
        )}
      </button>
    )
  }

  return (
    <>
      <button
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('text/automaten-tab-id', tab.id)
          e.dataTransfer.effectAllowed = 'move'
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('text/automaten-tab-id')) {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'move'
          }
        }}
        onDrop={(e) => {
          const sourceId = e.dataTransfer.getData('text/automaten-tab-id')
          if (sourceId && sourceId !== tab.id) {
            e.preventDefault()
            reorderTabs(sourceId, tab.id)
          }
        }}
        onClick={handleClick}
        onMouseDown={handleMiddleClick}
        onMouseEnter={() => setShowClose(true)}
        onMouseLeave={() => setShowClose(false)}
        onContextMenu={handleContextMenu}
        className={clsx(
          'h-8 flex items-center gap-2 px-3 rounded-t-lg transition-colors shrink-0 relative',
          'max-w-[240px] min-w-[120px]',
          tab.isActive ? 'bg-chrome-surface' : 'bg-transparent hover:bg-chrome-hover',
          tab.groupId && 'border-b-2',
        )}
        title={tab.title || 'New Tab'}
      >
        <FaviconDisplay />

        <span className="flex-1 truncate text-xs text-left">
          {tab.title || 'New Tab'}
        </span>

        {/* Audio indicator */}
        {(tab.isAudible || tab.isMuted) && !showClose && (
          <span className="shrink-0">
            {tab.isMuted ? (
              <VolumeX size={12} className="text-chrome-text-secondary" />
            ) : (
              <Volume2 size={12} className="text-chrome-text-secondary" />
            )}
          </span>
        )}

        {/* Close button */}
        {showClose && (
          <span
            onClick={handleClose}
            className="shrink-0 p-0.5 rounded hover:bg-chrome-active"
          >
            <X size={12} className="text-chrome-text-secondary" />
          </span>
        )}
      </button>

      {/* Context menu */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-50" onClick={closeContextMenu} />
          <div
            className="fixed z-50 bg-chrome-surface border border-chrome-border rounded-lg shadow-xl py-1 min-w-[180px]"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <ContextMenuItem
              label={tab.isPinned ? 'Unpin tab' : 'Pin tab'}
              onClick={() => { tab.isPinned ? unpinTab(tab.id) : pinTab(tab.id); closeContextMenu() }}
            />
            <ContextMenuItem
              label={tab.isMuted ? 'Unmute tab' : 'Mute tab'}
              onClick={() => { tab.isMuted ? unmuteTab(tab.id) : muteTab(tab.id); closeContextMenu() }}
            />
            <ContextMenuItem
              label="Duplicate tab"
              onClick={() => { duplicateTab(tab.id); closeContextMenu() }}
            />
            <div className="border-t border-chrome-border my-1" />
            <ContextMenuItem
              label="Close tab"
              onClick={() => { closeTab(tab.id); closeContextMenu() }}
            />
          </div>
        </>
      )}
    </>
  )
}

function ContextMenuItem({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left px-3 py-1.5 text-xs hover:bg-chrome-hover transition-colors text-chrome-text"
    >
      {label}
    </button>
  )
}
