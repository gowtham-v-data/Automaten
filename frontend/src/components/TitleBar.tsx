import { useState, useEffect } from 'react'
import { Minus, Square, X, Copy } from 'lucide-react'
import clsx from 'clsx'
import { isWebFallbackMode } from '@/lib/webOrbitFallback'

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false)
  const isWeb = isWebFallbackMode()

  useEffect(() => {
    window.orbit.window.isMaximized().then(setIsMaximized)
    const cleanup = window.orbit.window.onMaximizedChanged(setIsMaximized)
    return cleanup
  }, [])

  return (
    <div className="h-8 flex items-center bg-[#F4F4F6] border-b border-[#E4E4EA] drag-region select-none shrink-0">
      {/* App logo */}
      <div className="flex items-center gap-2 px-3 no-drag">
        <div className="w-[18px] h-[18px] rounded-[5px] bg-[#635BFF] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
          A
        </div>
        <span className="text-xs font-bold tracking-wider text-[#111827]">AUTOMATEN</span>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Window controls (Electron desktop only) */}
      {!isWeb && (
        <div className="flex items-center no-drag">
        <button
          onClick={() => window.orbit.window.minimize()}
          className="h-8 w-11 flex items-center justify-center hover:bg-chrome-hover transition-colors"
          title="Minimize"
        >
          <Minus size={14} className="text-chrome-text-secondary" />
        </button>
        <button
          onClick={() => window.orbit.window.maximize()}
          className="h-8 w-11 flex items-center justify-center hover:bg-chrome-hover transition-colors"
          title={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? (
            <Copy size={12} className="text-chrome-text-secondary" />
          ) : (
            <Square size={12} className="text-chrome-text-secondary" />
          )}
        </button>
        <button
          onClick={() => window.orbit.window.close()}
          className={clsx(
            'h-8 w-11 flex items-center justify-center transition-colors',
            'hover:bg-red-600'
          )}
          title="Close"
        >
          <X size={14} className="text-chrome-text-secondary" />
        </button>
        </div>
      )}
    </div>
  )
}
