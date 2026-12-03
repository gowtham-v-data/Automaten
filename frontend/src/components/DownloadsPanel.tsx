import {
  Pause, Play, X, FolderOpen, ExternalLink, CheckCircle2,
  AlertCircle, Loader2, Download
} from 'lucide-react'
import clsx from 'clsx'
import { useDownloadStore } from '@/stores/downloadStore'

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
}

export default function DownloadsPanel() {
  const downloads = useDownloadStore((s) => s.downloads)
  const pause = useDownloadStore((s) => s.pause)
  const resume = useDownloadStore((s) => s.resume)
  const cancel = useDownloadStore((s) => s.cancel)
  const openFile = useDownloadStore((s) => s.openFile)
  const showInFolder = useDownloadStore((s) => s.showInFolder)
  const clear = useDownloadStore((s) => s.clear)

  if (downloads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-chrome-text-secondary">
        <Download size={32} className="mb-2 opacity-50" />
        <p className="text-sm">No downloads</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {downloads.map((dl) => {
          const progress = dl.totalBytes > 0 ? (dl.receivedBytes / dl.totalBytes) * 100 : 0
          const isActive = dl.state === 'progressing'

          return (
            <div key={dl.id} className="bg-chrome-surface rounded-lg p-3">
              {/* Filename & status */}
              <div className="flex items-start gap-2 mb-2">
                <div className="shrink-0 mt-0.5">
                  {dl.state === 'progressing' && (
                    <Loader2 size={14} className="text-orbit-400 animate-spin" />
                  )}
                  {dl.state === 'completed' && (
                    <CheckCircle2 size={14} className="text-green-400" />
                  )}
                  {(dl.state === 'cancelled' || dl.state === 'interrupted') && (
                    <AlertCircle size={14} className="text-red-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-chrome-text truncate font-medium">
                    {dl.filename}
                  </p>
                  <p className="text-xs text-chrome-text-secondary truncate">{dl.url}</p>
                </div>
              </div>

              {/* Progress bar */}
              {isActive && (
                <div className="mb-2">
                  <div className="h-1 bg-chrome-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orbit-500 rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-chrome-text-secondary">
                      {formatBytes(dl.receivedBytes)} / {formatBytes(dl.totalBytes)}
                    </span>
                    <span className="text-xs text-chrome-text-secondary">
                      {progress.toFixed(0)}%
                    </span>
                  </div>
                </div>
              )}

              {/* Size for completed */}
              {dl.state === 'completed' && (
                <p className="text-xs text-chrome-text-secondary mb-2">
                  {formatBytes(dl.totalBytes)}
                </p>
              )}

              {/* Actions */}
              <div className="flex items-center gap-1">
                {isActive && !dl.isPaused && (
                  <ActionButton icon={Pause} title="Pause" onClick={() => pause(dl.id)} />
                )}
                {isActive && dl.isPaused && (
                  <ActionButton icon={Play} title="Resume" onClick={() => resume(dl.id)} />
                )}
                {isActive && (
                  <ActionButton icon={X} title="Cancel" onClick={() => cancel(dl.id)} />
                )}
                {dl.state === 'completed' && (
                  <>
                    <ActionButton icon={ExternalLink} title="Open file" onClick={() => openFile(dl.id)} />
                    <ActionButton icon={FolderOpen} title="Show in folder" onClick={() => showInFolder(dl.id)} />
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Clear */}
      <div className="p-3 border-t border-chrome-border">
        <button
          onClick={clear}
          className="w-full text-xs text-chrome-text-secondary hover:text-chrome-text py-1.5 rounded hover:bg-chrome-hover transition-colors"
        >
          Clear completed downloads
        </button>
      </div>
    </div>
  )
}

function ActionButton({
  icon: Icon,
  title,
  onClick
}: {
  icon: React.ElementType
  title: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="p-1.5 rounded hover:bg-chrome-hover transition-colors"
    >
      <Icon size={12} className="text-chrome-text-secondary" />
    </button>
  )
}
