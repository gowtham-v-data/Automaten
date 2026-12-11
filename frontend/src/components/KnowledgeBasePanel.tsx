import { useEffect, useState, useRef } from 'react'
import {
  Search, Upload, Globe, Trash2, Plus, Database,
  FileText, AlertTriangle, Loader2, ShieldCheck, History, BookOpen, ExternalLink
} from 'lucide-react'
import clsx from 'clsx'
import { useRAGStore } from '@/stores/ragStore'
import { useTabStore } from '@/stores/tabStore'
import { API_BASE } from '@/lib/api'
import MarkdownContent from '@/components/MarkdownContent'

type RagTab = 'query' | 'sources' | 'learning' | 'logs'

export default function KnowledgeBasePanel() {
  const [tab, setTab] = useState<RagTab>('query')
  const [query, setQuery] = useState('')
  const [showNewKb, setShowNewKb] = useState(false)
  const [newKbName, setNewKbName] = useState('')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [learningItems, setLearningItems] = useState<any[]>([])
  const [learningFilter, setLearningFilter] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const activeTab = useTabStore((s) => s.getActiveTab())
  const navigateTab = useTabStore((s) => s.navigateTab)
  const createTab = useTabStore((s) => s.createTab)

  const loadLearningHistory = async () => {
    try {
      const res = await fetch(`${API_BASE}/knowledge-bases/learning-history`)
      if (res.ok) {
        const data = await res.json()
        setLearningItems(data.items || [])
      }
    } catch {
      // ignore
    }
  }

  const knowledgeBases = useRAGStore((s) => s.knowledgeBases)
  const selectedKbId = useRAGStore((s) => s.selectedKbId)
  const documents = useRAGStore((s) => s.documents)
  const logs = useRAGStore((s) => s.logs)
  const lastResult = useRAGStore((s) => s.lastResult)
  const loading = useRAGStore((s) => s.loading)
  const ingesting = useRAGStore((s) => s.ingesting)
  const error = useRAGStore((s) => s.error)

  const loadKnowledgeBases = useRAGStore((s) => s.loadKnowledgeBases)
  const selectKb = useRAGStore((s) => s.selectKb)
  const createKnowledgeBase = useRAGStore((s) => s.createKnowledgeBase)
  const uploadFile = useRAGStore((s) => s.uploadFile)
  const indexCurrentPage = useRAGStore((s) => s.indexCurrentPage)
  const deleteDocument = useRAGStore((s) => s.deleteDocument)
  const queryKb = useRAGStore((s) => s.queryKb)

  useEffect(() => {
    loadKnowledgeBases()
    loadLearningHistory()
  }, [loadKnowledgeBases])

  const handleQuery = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || loading) return
    queryKb(query)
  }

  const handleCreateKb = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newKbName.trim()) return
    await createKnowledgeBase(newKbName, '')
    setNewKbName('')
    setShowNewKb(false)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const msg = await uploadFile(file)
    if (msg) setStatusMsg(msg)
    e.target.value = ''
  }

  const handleIndexPage = async () => {
    const msg = await indexCurrentPage()
    if (msg) setStatusMsg(msg)
  }

  return (
    <div className="flex flex-col h-full">
      {/* KB Selector */}
      <div className="p-3 border-b border-chrome-border space-y-2">
        <div className="flex items-center gap-1.5">
          <select
            value={selectedKbId}
            onChange={(e) => selectKb(e.target.value)}
            className="flex-1 h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
          >
            {knowledgeBases.map((kb) => (
              <option key={kb.id} value={kb.id}>
                {kb.name} ({kb.document_count})
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowNewKb(!showNewKb)}
            className="p-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-chrome-text-secondary"
            title="New Knowledge Base"
          >
            <Plus size={14} />
          </button>
        </div>

        {showNewKb && (
          <form onSubmit={handleCreateKb} className="flex gap-1.5">
            <input
              type="text"
              value={newKbName}
              onChange={(e) => setNewKbName(e.target.value)}
              placeholder="Knowledge base name..."
              className="flex-1 h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
              autoFocus
            />
            <button
              type="submit"
              className="px-2.5 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs"
            >
              Create
            </button>
          </form>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-chrome-border bg-chrome-surface/40">
        {(
          [
            { id: 'query', label: 'Ask KB', icon: Search },
            { id: 'learning', label: `Learning (${learningItems.length})`, icon: BookOpen },
            { id: 'sources', label: `Sources (${documents.length})`, icon: FileText },
            { id: 'logs', label: 'Logs', icon: History }
          ] as const
        ).map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={clsx(
                'flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors',
                tab === t.id
                  ? 'bg-orbit-600 text-white'
                  : 'text-chrome-text-secondary hover:bg-chrome-hover hover:text-chrome-text'
              )}
            >
              <Icon size={12} />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {error && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-xs text-red-300">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {statusMsg && (
          <div className="bg-orbit-600/15 border border-orbit-500/30 rounded-lg p-2 text-xs text-orbit-200">
            {statusMsg}
          </div>
        )}

        {tab === 'learning' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={learningFilter}
                onChange={(e) => setLearningFilter(e.target.value)}
                placeholder="Search what you learned (e.g. python, w3schools)..."
                className="flex-1 h-8 px-2.5 bg-chrome-surface border border-chrome-border rounded-lg text-xs text-chrome-text outline-none focus:border-orbit-500"
              />
              <button
                onClick={loadLearningHistory}
                className="px-2.5 h-8 rounded-lg bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text-secondary"
              >
                Refresh
              </button>
            </div>
            {learningItems.length === 0 ? (
              <div className="text-center py-8 text-xs text-chrome-text-secondary">
                No saved learning summaries yet. Open any tutorial (like W3Schools Python) and click <strong>Summarize Page</strong> in AI Assistant — it will be saved here automatically!
              </div>
            ) : (
              learningItems
                .filter((item) => {
                  const q = learningFilter.trim().toLowerCase()
                  if (!q) return true
                  return (
                    String(item.title || '').toLowerCase().includes(q) ||
                    String(item.source_uri || '').toLowerCase().includes(q)
                  )
                })
                .map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg border border-chrome-border bg-chrome-surface space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-chrome-text truncate">{item.title}</div>
                        <div className="text-[10px] text-orbit-600 truncate">{item.source_uri}</div>
                      </div>
                      <span className="text-[10px] text-chrome-text-secondary shrink-0">
                        {new Date(item.updated_at || item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      {item.source_uri && (
                        <button
                          onClick={() => {
                            if (activeTab) navigateTab(activeTab.id, item.source_uri)
                            else createTab(item.source_uri)
                          }}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-[11px]"
                        >
                          <ExternalLink size={11} /> Reopen Page
                        </button>
                      )}
                      <button
                        onClick={() => {
                          selectKb('learning-history-kb')
                          setQuery(`What did I learn from "${item.title}"?`)
                          setTab('query')
                        }}
                        className="px-2 py-1 rounded bg-chrome-bg hover:bg-chrome-hover border border-chrome-border text-[11px] text-chrome-text"
                      >
                        Review Summary
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        )}

        {tab === 'query' && (
          <div className="space-y-3">
            <form onSubmit={handleQuery} className="space-y-2">
              <div className="flex items-center gap-2 bg-chrome-surface border border-chrome-border focus-within:border-orbit-500 rounded-lg px-2.5 py-1.5">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask your knowledge base..."
                  className="flex-1 bg-transparent text-xs text-chrome-text outline-none placeholder:text-chrome-text-secondary"
                />
                <button
                  type="submit"
                  disabled={!query.trim() || loading}
                  className="px-2.5 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs disabled:opacity-40"
                >
                  {loading ? <Loader2 size={12} className="animate-spin" /> : 'Ask'}
                </button>
              </div>
            </form>

            {lastResult && (
              <div className="space-y-3">
                <div
                  className={clsx(
                    'rounded-lg p-3 border space-y-2',
                    lastResult.abstained
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-chrome-surface border-chrome-border'
                  )}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 font-medium text-orbit-300">
                      <ShieldCheck size={12} />
                      {lastResult.abstained ? 'Abstained (Insufficient Evidence)' : 'Grounded Answer'}
                    </span>
                    <span className="text-chrome-text-secondary">
                      Score: {lastResult.top_score.toFixed(2)}
                    </span>
                  </div>
                  <MarkdownContent content={lastResult.answer} />
                </div>

                {lastResult.citations.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-[11px] font-semibold text-chrome-text-secondary uppercase tracking-wider">
                      Citations ({lastResult.citations.length})
                    </h4>
                    {lastResult.citations.map((c) => (
                      <div
                        key={c.index}
                        className="bg-chrome-surface border border-chrome-border rounded p-2 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-orbit-300 truncate">
                            [{c.index}] {c.title}
                          </span>
                          <span className="text-[10px] text-chrome-text-secondary shrink-0">
                            {c.score.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-[11px] text-chrome-text-secondary line-clamp-3">
                          {c.snippet}
                        </p>
                        {c.source_uri.startsWith('http') && (
                          <button
                            onClick={() => window.orbit.tabs.create(c.source_uri)}
                            className="text-[11px] text-orbit-400 hover:underline truncate block max-w-full text-left"
                          >
                            {c.source_uri}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!lastResult && !loading && (
              <div className="text-center py-8 px-4 text-xs text-chrome-text-secondary space-y-1">
                <Database size={26} className="mx-auto mb-2 text-orbit-400 opacity-80" />
                <p className="font-medium text-chrome-text">Hybrid RAG Knowledge Base</p>
                <p>
                  Index PDFs, DOCX, Markdown/CSV files, or live webpages in the Sources tab, then ask questions with traceable citations.
                </p>
              </div>
            )}
          </div>
        )}

        {tab === 'sources' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,.csv,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={ingesting}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium disabled:opacity-50"
              >
                {ingesting ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                Upload File
              </button>
              <button
                onClick={handleIndexPage}
                disabled={ingesting}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text disabled:opacity-50"
              >
                <Globe size={12} className="text-orbit-400" />
                Index Webpage
              </button>
            </div>

            {documents.length === 0 ? (
              <p className="text-center py-8 text-xs text-chrome-text-secondary">
                No documents indexed in this knowledge base yet.
              </p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-start justify-between gap-2 bg-chrome-surface border border-chrome-border rounded p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-chrome-text truncate">{doc.title}</p>
                      <p className="text-[11px] text-chrome-text-secondary truncate">
                        {doc.source_type} · {doc.chunk_count} chunks · v{doc.version}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteDocument(doc.id)}
                      className="p-1 rounded hover:bg-chrome-hover text-red-400 shrink-0"
                      title="Delete document & vectors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'logs' && (
          <div className="space-y-2">
            {logs.length === 0 ? (
              <p className="text-center py-8 text-xs text-chrome-text-secondary">
                No retrieval logs yet.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="bg-chrome-surface border border-chrome-border rounded p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-chrome-text truncate">{log.query}</span>
                    <span
                      className={clsx(
                        'text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0',
                        log.abstained
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-[#EEECFF] text-[#4338CA] border border-[#D4D0FF]'
                      )}
                    >
                      {log.abstained ? 'abstained' : `score ${log.top_score.toFixed(2)}`}
                    </span>
                  </div>
                  <p className="text-[11px] text-chrome-text-secondary truncate">
                    Rewritten: {log.rewritten_query}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
