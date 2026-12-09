import { useEffect, useState } from 'react'
import {
  Play, FlaskConical, Save, Plus, Trash2, Sparkles,
  Loader2, AlertTriangle, Code2, Globe, ExternalLink
} from 'lucide-react'
import clsx from 'clsx'
import MarkdownContent from '@/components/MarkdownContent'
import { useTabStore } from '@/stores/tabStore'

import { API_BASE } from '@/lib/api'

interface SandboxFile {
  path: string
  size: number
}

export default function CodingPanel() {
  const [files, setFiles] = useState<SandboxFile[]>([])
  const [activeFile, setActiveFile] = useState<string>('main.py')
  const [code, setCode] = useState<string>('')
  const [newFileName, setNewFileName] = useState('')
  const [showNewFile, setShowNewFile] = useState(false)

  const [running, setRunning] = useState(false)
  const [runOutput, setRunOutput] = useState<{
    exit_code: number
    stdout: string
    stderr: string
    timed_out: boolean
  } | null>(null)

  const [aiTask, setAiTask] = useState<'generate' | 'explain' | 'debug' | 'test_gen'>('generate')
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiReply, setAiReply] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const createTab = useTabStore((s) => s.createTab)

  const handleImportFromPage = async () => {
    setError(null)
    setAiLoading(true)
    try {
      const ctx = await window.orbit.page.getContext()
      if (!ctx || !ctx.url || ctx.url === 'orbit://newtab') {
        throw new Error('Open a webpage (e.g. W3Schools Python) first.')
      }
      const res = await fetch(`${API_BASE}/coding/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: 'generate',
          prompt: `Extract or write a clean runnable ${activeFile.endsWith('.html') ? 'HTML' : 'Python'} example from this webpage (${ctx.title} - ${ctx.url}):\n\n${(ctx.textContent || '').slice(0, 4000)}`,
          code,
          filename: activeFile,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to extract code from page')
      const reply = data.reply || ''
      setAiReply(reply)
      const match = reply.match(/```(?:\w+)?\n([\s\S]*?)```/)
      if (match && match[1]) {
        setCode(match[1])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import code from page')
    } finally {
      setAiLoading(false)
    }
  }

  const handlePreviewInBrowser = async () => {
    const html = activeFile.endsWith('.html')
      ? code
      : `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;"><h2>${activeFile}</h2><pre style="background:#f8fafc;padding:16px;border-radius:8px;border:1px solid #e2e8f0;overflow:auto;">${code.replace(/</g, '&lt;')}</pre>${
          runOutput ? `<h3>Output (exit ${runOutput.exit_code})</h3><pre style="background:#0f172a;color:#e2e8f0;padding:16px;border-radius:8px;">${(runOutput.stdout || runOutput.stderr).replace(/</g, '&lt;')}</pre>` : ''
        }</body></html>`
    await createTab(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
  }

  const loadFiles = async (selectPath?: string) => {
    try {
      const res = await fetch(`${API_BASE}/coding/files`)
      if (!res.ok) return
      const data = await res.json()
      const list: SandboxFile[] = data.files || []
      setFiles(list)
      const target = selectPath || (list.some((f) => f.path === activeFile) ? activeFile : list[0]?.path)
      if (target) {
        await openFile(target)
      }
    } catch {
      // ignore
    }
  }

  const openFile = async (path: string) => {
    setActiveFile(path)
    try {
      const res = await fetch(`${API_BASE}/coding/files/read?path=${encodeURIComponent(path)}`)
      if (res.ok) {
        const data = await res.json()
        setCode(data.content || '')
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadFiles()
  }, [])

  const handleSave = async () => {
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/coding/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: activeFile, content: code })
      })
      if (!res.ok) throw new Error('Failed to save file')
      await loadFiles(activeFile)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  const handleCreateFile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFileName.trim()) return
    const path = newFileName.trim()
    await fetch(`${API_BASE}/coding/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, content: '# New sandbox file\n' })
    })
    setNewFileName('')
    setShowNewFile(false)
    await loadFiles(path)
  }

  const handleDeleteFile = async () => {
    if (!activeFile) return
    await fetch(`${API_BASE}/coding/files?path=${encodeURIComponent(activeFile)}`, {
      method: 'DELETE'
    })
    setCode('')
    await loadFiles()
  }

  const handleRun = async (mode: 'python' | 'pytest') => {
    setRunning(true)
    setError(null)
    try {
      await handleSave()
      const res = await fetch(`${API_BASE}/coding/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, entry_file: activeFile })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'Execution failed')
      }
      setRunOutput(await res.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Run failed')
    } finally {
      setRunning(false)
    }
  }

  const handleAiAssist = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!aiPrompt.trim() || aiLoading) return
    setAiLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/coding/assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_type: aiTask,
          prompt: aiPrompt.trim(),
          file_path: activeFile,
          error_output: runOutput?.stderr || undefined
        })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'AI assist failed')
      }
      const data = await res.json()
      setAiReply(data.reply)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI assist failed')
    } finally {
      setAiLoading(false)
    }
  }

  const applyFirstCodeBlock = () => {
    if (!aiReply) return
    const match = aiReply.match(/```(?:\w+)?\n([\s\S]*?)```/)
    if (match && match[1]) {
      setCode(match[1])
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* File bar */}
      <div className="p-2.5 border-b border-chrome-border space-y-2">
        <div className="flex items-center gap-1.5">
          <select
            value={activeFile}
            onChange={(e) => openFile(e.target.value)}
            className="flex-1 h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none"
          >
            {files.map((f) => (
              <option key={f.path} value={f.path}>
                {f.path}
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowNewFile(!showNewFile)}
            className="p-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-chrome-text-secondary"
            title="New file"
          >
            <Plus size={12} />
          </button>
          <button
            onClick={handleSave}
            className="p-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-orbit-400"
            title="Save file"
          >
            <Save size={12} />
          </button>
          <button
            onClick={handleDeleteFile}
            className="p-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-red-400"
            title="Delete file"
          >
            <Trash2 size={12} />
          </button>
        </div>

        {showNewFile && (
          <form onSubmit={handleCreateFile} className="flex gap-1.5">
            <input
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="e.g., test_main.py"
              className="flex-1 h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
              autoFocus
            />
            <button type="submit" className="px-2.5 py-1 rounded bg-orbit-600 text-white text-xs">
              Create
            </button>
          </form>
        )}

        {/* Run controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleRun('python')}
            disabled={running}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-green-600/20 hover:bg-green-600/30 border border-green-500/30 text-green-300 text-xs disabled:opacity-50"
          >
            {running ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
            Run Python
          </button>
          <button
            onClick={() => handleRun('pytest')}
            disabled={running}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text disabled:opacity-50"
          >
            <FlaskConical size={12} className="text-orbit-400" />
            Run Tests
          </button>
          <button
            onClick={handleImportFromPage}
            disabled={aiLoading}
            title="Import code example from current browser tab"
            className="flex items-center gap-1 px-2 py-1 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text disabled:opacity-50"
          >
            <Globe size={12} className="text-orbit-600" />
            From Page
          </button>
          <button
            onClick={handlePreviewInBrowser}
            title="Open preview in a new Automaten browser tab"
            className="flex items-center gap-1 px-2 py-1 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text"
          >
            <ExternalLink size={12} className="text-orbit-600" />
            Tab
          </button>
          <span className="ml-auto text-[10px] text-chrome-text-secondary flex items-center gap-1">
            <Code2 size={11} /> Sandboxed
          </span>
        </div>
      </div>

      {/* Editor + Output + AI Assist */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {error && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded p-2 text-xs text-red-300">
            <AlertTriangle size={13} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={10}
          spellCheck={false}
          className="w-full p-2.5 bg-[#16171a] border border-chrome-border focus:border-orbit-500 rounded-lg font-mono text-[11px] leading-relaxed text-orbit-100 outline-none resize-y"
        />

        {runOutput && (
          <div className="bg-chrome-surface border border-chrome-border rounded-lg p-2.5 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-chrome-text">Sandbox Output</span>
              <span
                className={clsx(
                  'px-1.5 py-0.5 rounded',
                  runOutput.exit_code === 0
                    ? 'bg-green-500/20 text-green-300'
                    : 'bg-red-500/20 text-red-300'
                )}
              >
                exit {runOutput.exit_code}
              </span>
            </div>
            {runOutput.stdout && (
              <pre className="text-[11px] font-mono text-chrome-text whitespace-pre-wrap break-words">
                {runOutput.stdout}
              </pre>
            )}
            {runOutput.stderr && (
              <pre className="text-[11px] font-mono text-red-300 whitespace-pre-wrap break-words">
                {runOutput.stderr}
              </pre>
            )}
          </div>
        )}

        {/* AI Coding Assist */}
        <form onSubmit={handleAiAssist} className="bg-chrome-surface border border-chrome-border rounded-lg p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-xs font-medium text-orbit-300">
              <Sparkles size={12} /> Coding Agent
            </span>
            <select
              value={aiTask}
              onChange={(e) => setAiTask(e.target.value as typeof aiTask)}
              className="h-6 px-1.5 bg-chrome-bg border border-chrome-border rounded text-[11px] text-chrome-text outline-none"
            >
              <option value="generate">Generate</option>
              <option value="explain">Explain</option>
              <option value="debug">Debug</option>
              <option value="test_gen">Generate Tests</option>
            </select>
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ask coding agent..."
              className="flex-1 h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
            />
            <button
              type="submit"
              disabled={!aiPrompt.trim() || aiLoading}
              className="px-2.5 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs disabled:opacity-40"
            >
              {aiLoading ? <Loader2 size={12} className="animate-spin" /> : 'Ask'}
            </button>
          </div>
        </form>

        {aiReply && (
          <div className="bg-chrome-surface border border-chrome-border rounded-lg p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-chrome-text-secondary">Agent Response</span>
              {aiReply.includes('```') && (
                <button
                  onClick={applyFirstCodeBlock}
                  className="text-[11px] text-orbit-400 hover:underline"
                >
                  Apply code to editor
                </button>
              )}
            </div>
            <MarkdownContent content={aiReply} />
          </div>
        )}
      </div>
    </div>
  )
}
