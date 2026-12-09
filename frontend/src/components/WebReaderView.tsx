import { useEffect, useState } from 'react'
import { ExternalLink, FileText, Globe, Loader2, RefreshCw } from 'lucide-react'
import { API_BASE } from '@/lib/api'
import { useTabStore } from '@/stores/tabStore'

interface WebPageData {
  url: string
  final_url: string
  title: string
  meta_description: string
  text_content: string
  links: { title: string; url: string }[]
  youtube_videos?: { video_id: string; title: string; url: string; thumbnail: string }[]
}

function getYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl)
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v')
      if (v) return `https://www.youtube.com/embed/${v}`
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.split('/')[2]
        if (id) return `https://www.youtube.com/embed/${id}`
      }
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.slice(1)
      if (id) return `https://www.youtube.com/embed/${id}`
    }
  } catch {
    // ignore
  }
  return null
}

export default function WebReaderView({ url, title }: { url: string; title: string }) {
  const [mode, setMode] = useState<'reader' | 'iframe'>('reader')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<WebPageData | null>(null)
  const [ytQuery, setYtQuery] = useState('')

  const activeTabId = useTabStore((s) => s.activeTabId)
  const navigateTab = useTabStore((s) => s.navigateTab)
  const ytEmbed = getYouTubeEmbedUrl(url)

  const loadPage = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/web/fetch?url=${encodeURIComponent(url)}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.detail || 'Failed to load webpage')
      setData(json)
      ;(window as unknown as { __CLOVER_WEB_PAGE_CONTEXT__?: unknown }).__CLOVER_WEB_PAGE_CONTEXT__ = {
        url: json.final_url || url,
        title: json.title || title,
        metaDescription: json.meta_description || '',
        textContent: json.text_content || '',
        interactiveElements: (json.links || []).slice(0, 20).map((l: { title: string; url: string }, idx: number) => ({
          index: idx + 1,
          tag: 'a',
          text: l.title,
          href: l.url,
          selector: `a[href="${l.url}"]`,
        })),
        capturedAt: Date.now(),
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setMode('reader')
    loadPage()
  }, [url])

  const openLink = (targetUrl: string) => {
    if (activeTabId) navigateTab(activeTabId, targetUrl)
  }

  return (
    <div className="absolute inset-0 flex flex-col bg-white text-chrome-text">
      {/* Top Bar */}
      <div className="h-9 px-2 sm:px-3 flex items-center justify-between bg-chrome-surface border-b border-chrome-border text-xs gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Globe size={13} className="text-emerald-600 shrink-0" />
          <span className="truncate text-chrome-text-secondary">{data?.title || url}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setMode('reader')}
            className={`px-2 py-0.5 rounded flex items-center gap-1 ${
              mode === 'reader' ? 'bg-orbit-600 text-white' : 'hover:bg-chrome-hover text-chrome-text-secondary'
            }`}
          >
            <FileText size={11} /> Reader
          </button>
          <button
            onClick={() => setMode('iframe')}
            className={`px-2 py-0.5 rounded ${
              mode === 'iframe' ? 'bg-orbit-600 text-white' : 'hover:bg-chrome-hover text-chrome-text-secondary'
            }`}
          >
            Iframe
          </button>
          <button onClick={loadPage} className="p-1 rounded hover:bg-chrome-hover text-chrome-text-secondary" title="Reload">
            <RefreshCw size={12} />
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-chrome-bg hover:bg-chrome-hover text-orbit-400"
          >
            Open <ExternalLink size={11} />
          </a>
        </div>
      </div>

      {/* Content */}
      {ytEmbed ? (
        <iframe
          src={ytEmbed}
          title={title || 'YouTube Video'}
          className="flex-1 w-full border-0 bg-black"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : mode === 'iframe' ? (
        <iframe
          src={url}
          title={title || 'Automaten Web Preview'}
          className="flex-1 w-full border-0 bg-white"
          sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
        />
      ) : (
        <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full space-y-5">
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-chrome-text-secondary py-12 justify-center">
              <Loader2 size={16} className="animate-spin text-emerald-400" />
              Loading {url}...
            </div>
          ) : error ? (
            <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-300 space-y-2">
              <div>Could not fetch page: {error}</div>
              <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-orbit-400 underline">
                Open {url} in a new browser tab <ExternalLink size={11} />
              </a>
            </div>
          ) : data ? (
            <>
              <div className="space-y-1 border-b border-chrome-border pb-3">
                <h1 className="text-xl font-semibold text-chrome-text">{data.title}</h1>
                <div className="text-xs text-emerald-400 break-all">{data.final_url}</div>
                {data.meta_description && (
                  <p className="text-xs text-chrome-text-secondary pt-1">{data.meta_description}</p>
                )}
              </div>

              {data.youtube_videos && data.youtube_videos.length > 0 && (
                <div className="space-y-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!ytQuery.trim()) return
                      openLink(`https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery.trim())}`)
                    }}
                    className="flex gap-2"
                  >
                    <input
                      value={ytQuery}
                      onChange={(e) => setYtQuery(e.target.value)}
                      placeholder="Search YouTube videos..."
                      className="flex-1 h-9 px-3 rounded-lg bg-chrome-surface border border-chrome-border text-xs text-chrome-text outline-none focus:border-red-500"
                    />
                    <button
                      type="submit"
                      className="px-4 h-9 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-medium"
                    >
                      Search YouTube
                    </button>
                  </form>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {data.youtube_videos.map((v) => (
                      <button
                        key={v.video_id}
                        onClick={() => openLink(v.url)}
                        className="text-left rounded-lg overflow-hidden border border-chrome-border bg-chrome-surface hover:border-red-500/60 transition-colors group"
                      >
                        <img src={v.thumbnail} alt={v.title} className="w-full aspect-video object-cover bg-black" />
                        <div className="p-2 text-xs font-medium text-chrome-text group-hover:text-red-400 line-clamp-2">
                          {v.title}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {data.links.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-chrome-text-secondary">
                    Page Links ({data.links.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {data.links.slice(0, 24).map((l, i) => (
                      <button
                        key={i}
                        onClick={() => openLink(l.url)}
                        className="text-left p-2.5 rounded border border-chrome-border bg-chrome-surface hover:border-emerald-500/50 hover:bg-chrome-hover transition-colors"
                      >
                        <div className="text-xs font-medium text-orbit-300 truncate">{l.title}</div>
                        <div className="text-[10px] text-chrome-text-secondary truncate">{l.url}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {data.text_content && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-chrome-text-secondary">
                    Extracted Page Content
                  </div>
                  <div className="p-4 rounded-lg border border-chrome-border bg-chrome-surface/60 text-xs leading-relaxed text-chrome-text whitespace-pre-wrap">
                    {data.text_content}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}
    </div>
  )
}
