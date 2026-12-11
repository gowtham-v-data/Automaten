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
      const res = await fetch(`${API_BASE}/coding/assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_type: 'generate',
          prompt: `Extract or write a clean runnable ${activeFile.endsWith('.html') ? 'HTML' : 'Python'} example from this webpage (${ctx.title} - ${ctx.url}):\n\n${(ctx.textContent || '').slice(0, 4000)}`,
          file_path: activeFile,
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
    <div className="flex flex-col h-full bg-white text-[#111827]">
      {/* File bar + Action grid */}
      <div className="p-3 border-b border-[#E4E4EA] bg-[#F4F4F6]/60 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <select
            value={activeFile}
            onChange={(e) => openFile(e.target.value)}
            className="flex-1 h-8 px-2.5 bg-white border border-[#E4E4EA] rounded-lg text-xs font-medium text-[#111827] outline-none focus:border-[#635BFF]"
          >
            {files.map((f) => (
              <option key={f.path} value={f.path}>
                {f.path}
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowNewFile(!showNewFile)}
            className="h-8 w-8 flex items-center justify-center rounded-lg bg-white hover:bg-[#ECECF1] border border-[#E4E4EA] text-[#4B5563] transition-colors cursor-pointer"
            title="New file"
          >
            <Plus size={14} />
          </button>
          <button
            onClick={handleSave}
            className="h-8 w-8 flex items-center justify-center rounded-lg bg-white hover:bg-[#EEECFF] border border-[#E4E4EA] text-[#635BFF] transition-colors cursor-pointer"
            title="Save file"
          >
            <Save size={14} />
          </button>
          <button
            onClick={handleDeleteFile}
            className="h-8 w-8 flex items-center justify-center rounded-lg bg-white hover:bg-rose-50 border border-[#E4E4EA] text-rose-600 transition-colors cursor-pointer"
            title="Delete file"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {showNewFile && (
          <form onSubmit={handleCreateFile} className="flex gap-1.5">
            <input
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="e.g., test_main.py"
              className="flex-1 h-8 px-2.5 bg-white border border-[#E4E4EA] rounded-lg text-xs text-[#111827] outline-none focus:border-[#635BFF]"
              autoFocus
            />
            <button
              type="submit"
              className="px-3 h-8 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-xs font-medium cursor-pointer"
            >
              Create
            </button>
          </form>
        )}

        {/* Clean 2x2 Action Grid */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => handleRun('python')}
            disabled={running}
            className="h-8 px-2.5 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-xs font-medium flex items-center justify-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            {running ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
            <span>Run Python</span>
          </button>
          <button
            onClick={() => handleRun('pytest')}
            disabled={running}
            className="h-8 px-2.5 rounded-lg bg-white hover:bg-[#ECECF1] border border-[#E4E4EA] text-xs font-medium text-[#111827] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <FlaskConical size={13} className="text-[#635BFF]" />
            <span>Run Tests</span>
          </button>
          <button
            onClick={handleImportFromPage}
            disabled={aiLoading}
            title="Import code example from current browser tab"
            className="h-8 px-2.5 rounded-lg bg-white hover:bg-[#ECECF1] border border-[#E4E4EA] text-xs font-medium text-[#111827] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Globe size={13} className="text-[#635BFF]" />
            <span>From Page</span>
          </button>
          <button
            onClick={handlePreviewInBrowser}
            title="Open preview in a new Automaten browser tab"
            className="h-8 px-2.5 rounded-lg bg-white hover:bg-[#ECECF1] border border-[#E4E4EA] text-xs font-medium text-[#111827] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ExternalLink size={13} className="text-[#635BFF]" />
            <span>Preview Tab</span>
          </button>
        </div>
      </div>

      {/* Editor + Output + AI Assist */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {error && (
          <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-lg p-2.5 text-xs text-rose-700">
            <AlertTriangle size={14} className="shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-xl overflow-hidden border border-[#E4E4EA] shadow-xs">
          <div className="px-3 py-1.5 bg-[#F4F4F6] border-b border-[#E4E4EA] flex items-center justify-between text-[11px] text-[#6B7280]">
            <span className="font-mono font-medium text-[#111827]">{activeFile}</span>
            <span className="inline-flex items-center gap-1">
              <Code2 size={11} className="text-[#635BFF]" /> Sandboxed
            </span>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={10}
            spellCheck={false}
            className="w-full p-3 bg-[#18181B] font-mono text-xs leading-relaxed text-[#F4F4F6] outline-none resize-y block"
          />
        </div>

        {runOutput && (
          <div className="bg-[#F4F4F6] border border-[#E4E4EA] rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111827]">Sandbox Output</span>
              <span
                className={clsx(
                  'px-2 py-0.5 rounded-md text-[11px] font-semibold',
                  runOutput.exit_code === 0
                    ? 'bg-[#EEECFF] text-[#4338CA]'
                    : 'bg-rose-100 text-rose-700'
                )}
              >
                exit {runOutput.exit_code}
              </span>
            </div>
            {runOutput.stdout && (
              <pre className="text-xs font-mono text-[#111827] bg-white border border-[#E4E4EA] rounded-lg p-2.5 whitespace-pre-wrap break-words">
                {runOutput.stdout}
              </pre>
            )}
            {runOutput.stderr && (
              <pre className="text-xs font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5 whitespace-pre-wrap break-words">
                {runOutput.stderr}
              </pre>
            )}
          </div>
        )}

        {/* AI Coding Assist */}
        <form onSubmit={handleAiAssist} className="bg-[#F4F4F6] border border-[#E4E4EA] rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
              <Sparkles size={13} className="text-[#635BFF]" /> Coding Agent
            </span>
            <select
              value={aiTask}
              onChange={(e) => setAiTask(e.target.value as typeof aiTask)}
              className="h-7 px-2 bg-white border border-[#E4E4EA] rounded-lg text-[11px] font-medium text-[#111827] outline-none focus:border-[#635BFF]"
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
              className="flex-1 h-8 px-2.5 bg-white border border-[#E4E4EA] rounded-lg text-xs text-[#111827] placeholder-[#6B7280] outline-none focus:border-[#635BFF]"
            />
            <button
              type="submit"
              disabled={!aiPrompt.trim() || aiLoading}
              className="px-3 h-8 rounded-lg bg-[#635BFF] hover:bg-[#5249F5] text-white text-xs font-medium disabled:opacity-50 transition-colors cursor-pointer"
            >
              {aiLoading ? <Loader2 size={13} className="animate-spin" /> : 'Ask'}
            </button>
          </div>
        </form>

        {aiReply && (
          <div className="bg-white border border-[#E4E4EA] rounded-xl p-3 space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111827]">Agent Response</span>
              {aiReply.includes('```') && (
                <button
                  onClick={applyFirstCodeBlock}
                  className="text-xs font-medium text-[#635BFF] hover:underline cursor-pointer"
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
