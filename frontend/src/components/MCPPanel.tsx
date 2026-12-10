import { useEffect, useState } from 'react'
import {
  Server, Plus, Trash2, RefreshCw, Play, FileUp, FileDown,
  AlertTriangle, CheckCircle2, Loader2, History, FileJson, Sparkles, ShieldAlert
} from 'lucide-react'
import clsx from 'clsx'
import MarkdownContent from '@/components/MarkdownContent'

import { API_BASE } from '@/lib/api'

interface MCPTool {
  name: string
  description?: string
}

interface MCPResource {
  uri: string
  name?: string
}

interface MCPServer {
  id: string
  name: string
  transport: string
  endpoint_or_cmd: string
  args: string[]
  status: string
  tools: MCPTool[]
  resources: MCPResource[]
}

interface MCPLog {
  id: string
  server_id: string
  tool_name: string
  status: string
  result_preview: string
  created_at: number
}

type McpTab = 'servers' | 'files' | 'logs'

export default function MCPPanel() {
  const [tab, setTab] = useState<McpTab>('servers')
  const [servers, setServers] = useState<MCPServer[]>([])
  const [logs, setLogs] = useState<MCPLog[]>([])

  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [importJson, setImportJson] = useState('')

  const [name, setName] = useState('')
  const [transport, setTransport] = useState<'http' | 'stdio'>('http')
  const [endpointOrCmd, setEndpointOrCmd] = useState('')
  const [argsText, setArgsText] = useState('')
  const [authToken, setAuthToken] = useState('')

  const [selectedTool, setSelectedTool] = useState<Record<string, string>>({})
  const [toolArgs, setToolArgs] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [output, setOutput] = useState<string | null>(null)
  const [askInput, setAskInput] = useState('')
  const [asking, setAsking] = useState(false)
  const [askAnswer, setAskAnswer] = useState<string | null>(null)
  const [pendingMcpApproval, setPendingMcpApproval] = useState<{
    instruction: string
    planned_call: Record<string, unknown>
    message: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [pickedFile, setPickedFile] = useState<{
    name: string
    path: string
    content: string
    size: number
  } | null>(null)

  const loadAll = async () => {
    try {
      const [sRes, lRes] = await Promise.all([
        fetch(`${API_BASE}/mcp/servers`),
        fetch(`${API_BASE}/mcp/logs`)
      ])
      if (sRes.ok) setServers((await sRes.json()).servers || [])
      if (lRes.ok) setLogs((await lRes.json()).logs || [])
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !endpointOrCmd.trim()) return
    setError(null)
    const args = argsText.trim() ? argsText.trim().split(/\s+/) : []
    const headers: Record<string, string> = {}
    if (transport === 'http' && authToken.trim()) {
      headers['Authorization'] = authToken.trim().startsWith('Bearer ')
        ? authToken.trim()
        : `Bearer ${authToken.trim()}`
    }
    const res = await fetch(`${API_BASE}/mcp/servers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        transport,
        endpoint_or_cmd: endpointOrCmd.trim(),
        args,
        headers
      })
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      setError(err.detail || 'Failed to register MCP server')
      return
    }
    const created: MCPServer = await res.json()
    setName('')
    setEndpointOrCmd('')
    setArgsText('')
    setAuthToken('')
    setShowAdd(false)
    await loadAll()
    await handleDiscover(created.id)
  }

  const handleImportJson = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!importJson.trim()) return
    setError(null)
    const res = await fetch(`${API_BASE}/mcp/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config_json: importJson })
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(data.detail || 'Import failed')
      return
    }
    setImportJson('')
    setShowImport(false)
    await loadAll()
    setOutput(`Imported ${data.count} MCP server(s). Click the refresh icon on any server to discover tools.`)
  }

  const handleDiscover = async (serverId: string) => {
    setBusyId(serverId)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/mcp/servers/${serverId}/discover`, { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.detail || `Discover failed (${res.status})`)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Discovery failed')
    } finally {
      setBusyId(null)
    }
  }

  const handleCallTool = async (srv: MCPServer) => {
    const toolName = selectedTool[srv.id] || srv.tools[0]?.name
    if (!toolName) return
    let args: Record<string, unknown> = {}
    if (toolArgs[srv.id]?.trim()) {
      try {
        args = JSON.parse(toolArgs[srv.id])
      } catch {
        setError('Tool arguments must be valid JSON.')
        return
      }
    }
    setBusyId(srv.id)
    setError(null)
    setOutput(null)
    try {
      const res = await fetch(`${API_BASE}/mcp/servers/${srv.id}/call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool_name: toolName, arguments: args })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.detail || `Tool call failed (${res.status})`)
      setOutput(JSON.stringify(data.result, null, 2))
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tool call failed')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (serverId: string) => {
    await fetch(`${API_BASE}/mcp/servers/${serverId}`, { method: 'DELETE' })
    await loadAll()
  }

  const handlePickFile = async () => {
    setError(null)
    try {
      const file = await window.orbit.files.pickAndRead()
      if (file) setPickedFile(file)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read file')
    }
  }

  const handleSaveOutput = async () => {
    const text = output || pickedFile?.content || ''
    if (!text) return
    const res = await window.orbit.files.saveFile(pickedFile?.name || 'mcp-output.json', text)
    if (res.saved) {
      setOutput(`Saved to ${res.path}`)
    }
  }

  const runAskMcp = async (approved: boolean, overridePlan?: Record<string, unknown>) => {
    if (!askInput.trim() && !overridePlan) return
    setAsking(true)
    setError(null)
    setAskAnswer(null)
    try {
      const res = await fetch(`${API_BASE}/mcp/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: askInput.trim(),
          approved,
          planned_call: overridePlan || null
        })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.detail || `MCP Ask failed (${res.status})`)
      if (data.requires_approval) {
        setPendingMcpApproval({
          instruction: askInput.trim(),
          planned_call: data.planned_call,
          message: data.message
        })
      } else {
        setPendingMcpApproval(null)
        setAskAnswer(data.answer || JSON.stringify(data.result, null, 2))
      }
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'MCP Ask failed')
    } finally {
      setAsking(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 px-3 py-2 border-b border-chrome-border bg-chrome-surface/40">
        {(
          [
            { id: 'servers', label: `MCP (${servers.length})`, icon: Server },
            { id: 'files', label: 'Files', icon: FileUp },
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

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {error && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-red-300">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {output && (
          <div className="bg-orbit-500/10 border border-orbit-500/30 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center justify-between text-green-300 font-medium">
              <span className="flex items-center gap-1">
                <CheckCircle2 size={13} /> Result
              </span>
              <div className="flex gap-2">
                <button onClick={handleSaveOutput} className="text-[11px] underline">
                  Save to File
                </button>
                <button onClick={() => setOutput(null)} className="text-[11px] underline">
                  Dismiss
                </button>
              </div>
            </div>
            <pre className="text-[11px] font-mono text-chrome-text whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
              {output}
            </pre>
          </div>
        )}

        {tab === 'servers' && (
          <div className="space-y-2.5">
            {/* Natural-language MCP Tool Runner */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                runAskMcp(false)
              }}
              className="bg-chrome-surface border border-chrome-border rounded-lg p-2.5 space-y-2"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-orbit-300">
                <Sparkles size={12} /> Ask Connected MCP Tools
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={askInput}
                  onChange={(e) => setAskInput(e.target.value)}
                  placeholder="e.g., List my GitHub repos / Create repo orbit-demo"
                  className="flex-1 h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
                />
                <button
                  type="submit"
                  disabled={!askInput.trim() || asking}
                  className="px-2.5 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs disabled:opacity-40"
                >
                  {asking ? <Loader2 size={12} className="animate-spin" /> : 'Ask'}
                </button>
              </div>
            </form>

            {pendingMcpApproval && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <ShieldAlert size={14} /> Approval Required
                </div>
                <p className="text-chrome-text">{pendingMcpApproval.message}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => runAskMcp(true, pendingMcpApproval.planned_call)}
                    className="px-3 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs"
                  >
                    Approve &amp; Run
                  </button>
                  <button
                    onClick={() => setPendingMcpApproval(null)}
                    className="px-3 py-1 rounded bg-red-600/30 text-red-200 text-xs"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}

            {askAnswer && (
              <div className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-1">
                <MarkdownContent content={askAnswer} />
              </div>
            )}

            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  setShowAdd(!showAdd)
                  setShowImport(false)
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white font-medium"
              >
                <Plus size={13} /> Add MCP Server
              </button>
              <button
                onClick={() => {
                  setShowImport(!showImport)
                  setShowAdd(false)
                }}
                className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-chrome-text"
                title="Import Claude/ChatGPT mcpServers JSON"
              >
                <FileJson size={13} /> Import JSON
              </button>
            </div>

            {showImport && (
              <form
                onSubmit={handleImportJson}
                className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2"
              >
                <p className="text-[11px] text-chrome-text-secondary">
                  Paste Claude Desktop / Cursor / ChatGPT <code>mcpServers</code> JSON:
                </p>
                <textarea
                  rows={5}
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                  placeholder='{"mcpServers": {"fetch": {"command": "uvx", "args": ["mcp-server-fetch"]}}}'
                  className="w-full p-2 bg-chrome-bg border border-chrome-border rounded font-mono text-[11px] text-chrome-text outline-none"
                />
                <button
                  type="submit"
                  className="w-full py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white font-medium"
                >
                  Import Servers
                </button>
              </form>
            )}

            {showAdd && (
              <form
                onSubmit={handleRegister}
                className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-chrome-text-secondary">Quick Preset:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setName('GitHub MCP')
                      setTransport('http')
                      setEndpointOrCmd('https://api.githubcopilot.com/mcp/')
                    }}
                    className="text-[11px] text-orbit-400 hover:underline"
                  >
                    Fill GitHub MCP
                  </button>
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Server name (e.g., GitHub MCP / Filesystem MCP)"
                  required
                  className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs"
                />
                <select
                  value={transport}
                  onChange={(e) => setTransport(e.target.value as 'http' | 'stdio')}
                  className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs"
                >
                  <option value="http">HTTP / Streamable HTTP (Remote MCP)</option>
                  <option value="stdio">Stdio Command (npx / uvx / python)</option>
                </select>
                <input
                  type="text"
                  value={endpointOrCmd}
                  onChange={(e) => setEndpointOrCmd(e.target.value)}
                  placeholder={transport === 'http' ? 'https://api.example.com/mcp' : 'npx / uvx / python'}
                  required
                  className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs"
                />
                {transport === 'http' ? (
                  <input
                    type="password"
                    value={authToken}
                    onChange={(e) => setAuthToken(e.target.value)}
                    placeholder="Optional Bearer token (for remote MCP)"
                    className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs"
                  />
                ) : (
                  <input
                    type="text"
                    value={argsText}
                    onChange={(e) => setArgsText(e.target.value)}
                    placeholder="Args (e.g., -y @modelcontextprotocol/server-filesystem C:\docs)"
                    className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs"
                  />
                )}
                <button
                  type="submit"
                  className="w-full py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white font-medium"
                >
                  Connect &amp; Discover Tools
                </button>
              </form>
            )}

            {servers.length === 0 ? (
              <p className="text-center py-8 text-chrome-text-secondary">
                No MCP servers configured. Click Add MCP Server or Import JSON to connect Claude/ChatGPT/remote MCP tools.
              </p>
            ) : (
              servers.map((srv) => (
                <div
                  key={srv.id}
                  className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-semibold text-chrome-text truncate">{srv.name}</p>
                        <span
                          className={clsx(
                            'text-[10px] px-1.5 py-0.5 rounded capitalize',
                            srv.status === 'connected'
                              ? 'bg-orbit-500/20 text-green-300'
                              : srv.status === 'error'
                                ? 'bg-red-500/20 text-red-300'
                                : 'bg-chrome-bg text-chrome-text-secondary'
                          )}
                        >
                          {srv.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-chrome-text-secondary truncate">
                        {srv.transport} · {srv.endpoint_or_cmd}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleDiscover(srv.id)}
                        disabled={busyId === srv.id}
                        className="p-1 rounded hover:bg-chrome-hover text-orbit-400"
                        title="Discover tools & resources"
                      >
                        {busyId === srv.id ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <RefreshCw size={12} />
                        )}
                      </button>
                      <button
                        onClick={() => handleDelete(srv.id)}
                        className="p-1 rounded hover:bg-chrome-hover text-red-400"
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {srv.tools.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-chrome-border/60">
                      <div className="flex gap-1.5">
                        <select
                          value={selectedTool[srv.id] || srv.tools[0]?.name || ''}
                          onChange={(e) =>
                            setSelectedTool((prev) => ({ ...prev, [srv.id]: e.target.value }))
                          }
                          className="flex-1 h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs"
                        >
                          {srv.tools.map((t) => (
                            <option key={t.name} value={t.name}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleCallTool(srv)}
                          disabled={busyId === srv.id}
                          className="flex items-center gap-1 px-2.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs"
                        >
                          <Play size={11} /> Call
                        </button>
                      </div>
                      <input
                        type="text"
                        value={toolArgs[srv.id] || ''}
                        onChange={(e) =>
                          setToolArgs((prev) => ({ ...prev, [srv.id]: e.target.value }))
                        }
                        placeholder='JSON arguments (e.g., {"path": "readme.md"})'
                        className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-[11px]"
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'files' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <button
                onClick={handlePickFile}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded bg-orbit-600 hover:bg-orbit-700 text-white font-medium"
              >
                <FileUp size={13} /> Open Local File
              </button>
              {pickedFile && (
                <button
                  onClick={handleSaveOutput}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-chrome-text"
                >
                  <FileDown size={13} /> Save As...
                </button>
              )}
            </div>

            {pickedFile ? (
              <div className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-orbit-300 truncate">{pickedFile.name}</span>
                  <span className="text-[11px] text-chrome-text-secondary">
                    {pickedFile.size} bytes
                  </span>
                </div>
                <pre className="text-[11px] font-mono text-chrome-text whitespace-pre-wrap break-words max-h-72 overflow-y-auto bg-chrome-bg p-2 rounded border border-chrome-border">
                  {pickedFile.content}
                </pre>
              </div>
            ) : (
              <p className="text-center py-8 text-chrome-text-secondary">
                Select any local file via the native file dialog to inspect its contents, pass it to AI Chat, or export outputs back to disk.
              </p>
            )}
          </div>
        )}

        {tab === 'logs' && (
          <div className="space-y-2">
            {logs.length === 0 ? (
              <p className="text-center py-8 text-chrome-text-secondary">No MCP tool calls yet.</p>
            ) : (
              logs.map((l) => (
                <div
                  key={l.id}
                  className="bg-chrome-surface border border-chrome-border rounded p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-orbit-300">{l.tool_name}</span>
                    <span
                      className={clsx(
                        'text-[10px] px-1.5 py-0.5 rounded',
                        l.status === 'succeeded'
                          ? 'bg-orbit-500/20 text-green-300'
                          : 'bg-red-500/20 text-red-300'
                      )}
                    >
                      {l.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-chrome-text-secondary truncate">
                    {l.result_preview}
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
