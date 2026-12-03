import { ChevronLeft, ChevronRight, RotateCw, X, Home } from 'lucide-react'
import clsx from 'clsx'
import { useTabStore } from '@/stores/tabStore'

export default function NavigationControls() {
  const activeTab = useTabStore((s) => s.getActiveTab())
  const goBack = useTabStore((s) => s.goBack)
  const goForward = useTabStore((s) => s.goForward)
  const reload = useTabStore((s) => s.reload)
  const stop = useTabStore((s) => s.stop)

  const NavButton = ({
    onClick,
    disabled,
    title,
    children
  }: {
    onClick: () => void
    disabled?: boolean
    title: string
    children: React.ReactNode
  }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={clsx(
        'p-1.5 rounded transition-colors',
        disabled
          ? 'opacity-30 cursor-not-allowed'
          : 'hover:bg-chrome-hover active:bg-chrome-active'
      )}
    >
      {children}
    </button>
  )

  return (
    <div className="flex items-center gap-0.5 no-drag shrink-0">
      <NavButton
        onClick={() => activeTab && goBack(activeTab.id)}
        disabled={!activeTab?.canGoBack}
        title="Back (Alt+←)"
      >
        <ChevronLeft size={16} className="text-chrome-text-secondary" />
      </NavButton>

      <NavButton
        onClick={() => activeTab && goForward(activeTab.id)}
        disabled={!activeTab?.canGoForward}
        title="Forward (Alt+→)"
      >
        <ChevronRight size={16} className="text-chrome-text-secondary" />
      </NavButton>

      {activeTab?.isLoading ? (
        <NavButton
          onClick={() => activeTab && stop(activeTab.id)}
          title="Stop loading"
        >
          <X size={16} className="text-chrome-text-secondary" />
        </NavButton>
      ) : (
        <NavButton
          onClick={() => activeTab && reload(activeTab.id)}
          disabled={!activeTab?.url}
          title="Reload (F5)"
        >
          <RotateCw size={14} className="text-chrome-text-secondary" />
        </NavButton>
      )}

      <NavButton
        onClick={() => activeTab && useTabStore.getState().navigateTab(activeTab.id, 'https://www.google.com')}
        title="Home"
      >
        <Home size={15} className="text-chrome-text-secondary" />
      </NavButton>
    </div>
  )
}
