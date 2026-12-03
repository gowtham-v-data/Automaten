import { useEffect, useState } from 'react'
import {
  FileSearch, Activity, Play, Download, HardDriveDownload,
  Loader2, AlertTriangle, CheckCircle2
} from 'lucide-react'
import clsx from 'clsx'
import MarkdownContent from '@/components/MarkdownContent'

import { API_BASE } from '@/lib/api'

interface ResearchReport {
  id: string
  topic: string
  sub_questions: string[]
  report_markdown: string
  citations: string[]
  status: string
  created_at: number
}

interface SystemMetrics {
  uptime_seconds: number
  db_size_bytes: number
  counts: Record<string, number>
  quality: {
    recovery_attempts: number
    recovery_success_rate: number
    rag_queries: number
    rag_abstention_rate: number
  }
}

type Tab = 'research' | 'system'

export default function ResearchPanel() {
  const [tab, setTab] = useState<Tab>('research')
  const [topic, setTopic] = useState('')
  const [includePage, setIncludePage] = useState(true)
  const [loading, setLoading] = useState(false)
  const [reports, setReports] = useState<{ id: string; topic: string; created_at: number }[]>([])
  const [activeReport, setActiveReport] = useState<ResearchReport | null>(null)
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null)
  const [backupMsg, setBackupMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadReports = async () => {
    try {
      const res = await fetch(`${API_BASE}/research/runs`)
      if (res.ok) setReports((await res.json()).reports || [])
    } catch {
      // ignore
    }
  }

  const loadMetrics = async () => {
    try {
      const res = await fetch(`${API_BASE}/system/metrics`)
      if (res.ok) setMetrics(await res.json())
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadReports()
    loadMetrics()
  }, [])

  const handleRunResearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!topic.trim() || loading) return
    setLoading(true)
    setError(null)
    try {
      const pageContext = includePage ? await window.orbit.page.getContext() : null
      const res = await fetch(`${API_BASE}/research/runs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), page_context: pageContext })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.detail || `Research failed (${res.status})`)
      setActiveReport(data)
      await loadReports()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Research failed')
    } finally {
      setLoading(false)
    }
  }

  const selectReport = async (id: string) => {
    const res = await fetch(`${API_BASE}/research/runs/${id}`)
    if (res.ok) setActiveReport(await res.json())
  }

  const exportReport = async (fmt: 'md' | 'csv' | 'txt') => {
    if (!activeReport) return
    const res = await fetch(`${API_BASE}/research/runs/${activeReport.id}/export?format=${fmt}`)
    if (!res.ok) return
    const text = await res.text()
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `orbit-report-${activeReport.id.slice(0, 8)}.${fmt}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleBackup = async () => {
    setBackupMsg(null)
    const res = await fetch(`${API_BASE}/system/backup`, { method: 'POST' })
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
      setBackupMsg(`Backup saved: ${data.backup_path} (${Math.round(data.size_bytes / 1024)} KB)`)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 px-3 py-2 border-b border-chrome-border bg-chrome-surface/40">
        {(
          [
            { id: 'research', label: 'Research & Reports', icon: FileSearch },
            { id: 'system', label: 'System & Health', icon: Activity }
          ] as const
        ).map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id)
                if (t.id === 'system') loadMetrics()
              }}
              className={clsx(
                'flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors',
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

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {error && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-xs text-red-300">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {tab === 'research' && (
          <div className="space-y-3">
            <form onSubmit={handleRunResearch} className="space-y-2">
              <textarea
                rows={2}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Research topic (e.g., 'Compare 10 cloud platforms on pricing and GPU support')"
                className="w-full p-2 bg-chrome-surface border border-chrome-border focus:border-orbit-500 rounded-lg text-xs text-chrome-text outline-none resize-none"
              />
              <div className="flex items-center justify-between">
                <button
                  type="submit"
                  disabled={!topic.trim() || loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium disabled:opacity-40"
                >
                  {loading ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                  Generate Report
                </button>
                <label className="flex items-center gap-1.5 text-[11px] text-chrome-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePage}
                    onChange={(e) => setIncludePage(e.target.checked)}
                    className="accent-orbit-500"
                  />
                  Page context
                </label>
              </div>
            </form>

            {reports.length > 0 && (
              <select
                value={activeReport?.id || ''}
                onChange={(e) => e.target.value && selectReport(e.target.value)}
                className="w-full h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text"
              >
                <option value="">Select saved report...</option>
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.topic.slice(0, 52)}
                  </option>
                ))}
              </select>
            )}

            {activeReport && (
              <div className="space-y-2">
                <div className="flex items-center justify-between bg-chrome-surface border border-chrome-border rounded p-2">
                  <span className="text-[11px] font-medium text-orbit-300">Export Report</span>
                  <div className="flex gap-1">
                    {(['md', 'csv', 'txt'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => exportReport(fmt)}
                        className="flex items-center gap-1 px-2 py-0.5 rounded bg-chrome-bg hover:bg-chrome-hover border border-chrome-border text-[10px] uppercase text-chrome-text"
                      >
                        <Download size={10} /> {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-chrome-surface border border-chrome-border rounded-lg p-3">
                  <MarkdownContent content={activeReport.report_markdown} />
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'system' && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-chrome-text">Platform Health &amp; Metrics</span>
              <button onClick={loadMetrics} className="text-[11px] text-orbit-400 hover:underline">
                Refresh
              </button>
            </div>

            {metrics && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-chrome-surface border border-chrome-border rounded p-2.5">
                    <p className="text-[11px] text-chrome-text-secondary">Backend Uptime</p>
                    <p className="text-sm font-semibold text-chrome-text">{metrics.uptime_seconds}s</p>
                  </div>
                  <div className="bg-chrome-surface border border-chrome-border rounded p-2.5">
                    <p className="text-[11px] text-chrome-text-secondary">Database Size</p>
                    <p className="text-sm font-semibold text-chrome-text">
                      {Math.round(metrics.db_size_bytes / 1024)} KB
                    </p>
                  </div>
                  <div className="bg-chrome-surface border border-chrome-border rounded p-2.5">
                    <p className="text-[11px] text-chrome-text-secondary">Recovery Success</p>
                    <p className="text-sm font-semibold text-green-400">
                      {Math.round(metrics.quality.recovery_success_rate * 100)}%
                    </p>
                  </div>
                  <div className="bg-chrome-surface border border-chrome-border rounded p-2.5">
                    <p className="text-[11px] text-chrome-text-secondary">RAG Abstention</p>
                    <p className="text-sm font-semibold text-orbit-300">
                      {Math.round(metrics.quality.rag_abstention_rate * 100)}%
                    </p>
                  </div>
                </div>

                <div className="bg-chrome-surface border border-chrome-border rounded p-3 space-y-1">
                  <p className="font-semibold text-chrome-text mb-1">Platform Resources</p>
                  {Object.entries(metrics.counts).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-[11px]">
                      <span className="text-chrome-text-secondary capitalize">{k.replace('_', ' ')}</span>
                      <span className="text-chrome-text font-medium">{v}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <button
              onClick={handleBackup}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded bg-orbit-600 hover:bg-orbit-700 text-white font-medium"
            >
              <HardDriveDownload size={14} /> Create SQLite Backup
            </button>

            {backupMsg && (
              <div className="flex items-start gap-2 bg-green-500/10 border border-green-500/30 rounded p-2.5 text-[11px] text-green-300 break-all">
                <CheckCircle2 size={13} className="shrink-0 mt-0.5" />
                <span>{backupMsg}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
