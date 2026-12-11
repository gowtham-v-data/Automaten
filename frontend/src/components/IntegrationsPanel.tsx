import { useEffect, useState } from 'react'
import {
  Plug, Plus, Trash2, Play, ShieldAlert, CheckCircle2,
  AlertTriangle, History, Loader2
} from 'lucide-react'
import clsx from 'clsx'

import { API_BASE } from '@/lib/api'

interface IntegrationCatalogItem {
  id: string
  name: string
  category: string
  auth_type: string
  description: string
  supported_actions: string[]
}

interface IntegrationConnection {
  id: string
  integration_id: string
  integration_name: string
  category: string
  account_label: string
  endpoint_url: string
  status: string
  supported_actions: string[]
  require_approval_for_write: boolean
}

interface IntegrationEvent {
  id: string
  connection_id: string
  action_name: string
  status: string
  details: Record<string, unknown>
  created_at: number
}

type IntTab = 'connections' | 'catalog' | 'events'

export default function IntegrationsPanel() {
  const [tab, setTab] = useState<IntTab>('connections')
  const [catalog, setCatalog] = useState<IntegrationCatalogItem[]>([])
  const [connections, setConnections] = useState<IntegrationConnection[]>([])
  const [events, setEvents] = useState<IntegrationEvent[]>([])

  const [connectingId, setConnectingId] = useState<string | null>(null)
  const [accountLabel, setAccountLabel] = useState('')
  const [secret, setSecret] = useState('')
  const [endpointUrl, setEndpointUrl] = useState('')
  const [requireApproval, setRequireApproval] = useState(true)

  const [selectedAction, setSelectedAction] = useState<Record<string, string>>({})
  const [actionParams, setActionParams] = useState<Record<string, string>>({})
  const [runningConnId, setRunningConnId] = useState<string | null>(null)
  const [pendingApproval, setPendingApproval] = useState<{
    connId: string
    actionName: string
    params: Record<string, unknown>
    message: string
  } | null>(null)
  const [actionOutput, setActionOutput] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadAll = async () => {
    try {
      const [catRes, connRes, evRes] = await Promise.all([
        fetch(`${API_BASE}/integrations`),
        fetch(`${API_BASE}/integrations/connections`),
        fetch(`${API_BASE}/integrations/events`)
      ])
      if (catRes.ok) setCatalog((await catRes.json()).integrations || [])
      if (connRes.ok) {
        const list: IntegrationConnection[] = (await connRes.json()).connections || []
        setConnections(list)
        if (list.length === 0) setTab('catalog')
      }
      if (evRes.ok) setEvents((await evRes.json()).events || [])
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!connectingId || !accountLabel.trim()) return
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/integrations/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          integration_id: connectingId,
          account_label: accountLabel.trim(),
          secret,
          endpoint_url: endpointUrl,
          require_approval_for_write: requireApproval
        })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || 'Connect failed')
      }
      setConnectingId(null)
      setAccountLabel('')
      setSecret('')
      setEndpointUrl('')
      await loadAll()
      setTab('connections')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connect failed')
    }
  }

  const handleDisconnect = async (connId: string) => {
    await fetch(`${API_BASE}/integrations/connections/${connId}`, { method: 'DELETE' })
    await loadAll()
  }

  const runAction = async (conn: IntegrationConnection, approved: boolean, overrideParams?: Record<string, unknown>) => {
    const actionName = selectedAction[conn.id] || conn.supported_actions[0]
    if (!actionName) return

    let parsedParams: Record<string, unknown> = overrideParams || {}
    if (!overrideParams && actionParams[conn.id]?.trim()) {
      try {
        parsedParams = JSON.parse(actionParams[conn.id])
      } catch {
        setError('Action parameters must be valid JSON.')
        return
      }
    }

    setRunningConnId(conn.id)
    setError(null)
    setActionOutput(null)

    try {
      const res = await fetch(`${API_BASE}/integrations/connections/${conn.id}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action_name: actionName, params: parsedParams, approved })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.detail || `Action failed (${res.status})`)
      }
      if (data.requires_approval) {
        setPendingApproval({
          connId: conn.id,
          actionName,
          params: parsedParams,
          message: data.message
        })
      } else {
        setPendingApproval(null)
        setActionOutput(JSON.stringify(data.result, null, 2))
      }
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setRunningConnId(null)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-chrome-border bg-chrome-surface/40">
        {(
          [
            { id: 'connections', label: `Connected (${connections.length})`, icon: Plug },
            { id: 'catalog', label: 'Catalog', icon: Plus },
            { id: 'events', label: 'Events', icon: History }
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

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {error && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-xs text-red-300">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {pendingApproval && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <ShieldAlert size={14} />
              Authorization Required
            </div>
            <p className="text-xs text-chrome-text">{pendingApproval.message}</p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const conn = connections.find((c) => c.id === pendingApproval.connId)
                  if (conn) runAction(conn, true, pendingApproval.params)
                }}
                className="px-3 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs"
              >
                Approve &amp; Execute
              </button>
              <button
                onClick={() => setPendingApproval(null)}
                className="px-3 py-1 rounded bg-red-600/30 hover:bg-red-600/50 text-red-200 text-xs"
              >
                Reject
              </button>
            </div>
          </div>
        )}

        {actionOutput && (
          <div className="bg-orbit-500/10 border border-orbit-500/30 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-green-300">
              <span className="flex items-center gap-1">
                <CheckCircle2 size={13} /> Action Result
              </span>
              <button onClick={() => setActionOutput(null)} className="text-[11px] underline">
                Dismiss
              </button>
            </div>
            <pre className="text-[11px] font-mono text-chrome-text whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
              {actionOutput}
            </pre>
          </div>
        )}

        {tab === 'connections' && (
          <div className="space-y-2.5">
            {connections.length === 0 ? (
              <div className="text-center py-8 text-xs text-chrome-text-secondary">
                No integrations connected yet. Open the Catalog tab to connect Gmail, Calendar, Drive, Sheets, Slack, or n8n.
              </div>
            ) : (
              connections.map((conn) => (
                <div
                  key={conn.id}
                  className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-chrome-text">{conn.integration_name}</p>
                      <p className="text-[11px] text-chrome-text-secondary">{conn.account_label}</p>
                    </div>
                    <button
                      onClick={() => handleDisconnect(conn.id)}
                      className="p-1 rounded hover:bg-chrome-hover text-red-400"
                      title="Disconnect"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  <div className="flex gap-1.5">
                    <select
                      value={selectedAction[conn.id] || conn.supported_actions[0] || ''}
                      onChange={(e) =>
                        setSelectedAction((prev) => ({ ...prev, [conn.id]: e.target.value }))
                      }
                      className="flex-1 h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text outline-none"
                    >
                      {conn.supported_actions.map((act) => (
                        <option key={act} value={act}>
                          {act}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => runAction(conn, false)}
                      disabled={runningConnId === conn.id}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs disabled:opacity-50"
                    >
                      {runningConnId === conn.id ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Play size={12} />
                      )}
                      Run
                    </button>
                  </div>

                  <input
                    type="text"
                    value={actionParams[conn.id] || ''}
                    onChange={(e) =>
                      setActionParams((prev) => ({ ...prev, [conn.id]: e.target.value }))
                    }
                    placeholder='Optional JSON params (e.g., {"context": "..."})'
                    className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-[11px] text-chrome-text outline-none focus:border-orbit-500"
                  />
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'catalog' && (
          <div className="space-y-2.5">
            {catalog.map((item) => (
              <div
                key={item.id}
                className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-chrome-text">{item.name}</p>
                    <p className="text-[11px] text-chrome-text-secondary mt-0.5">
                      {item.description}
                    </p>
                  </div>
                  <button
                    onClick={() => setConnectingId(connectingId === item.id ? null : item.id)}
                    className="px-2.5 py-1 rounded-md bg-[#EEECFF] hover:bg-[#E0DCFF] text-[#4338CA] border border-[#D4D0FF] font-medium text-xs shrink-0 transition-colors"
                  >
                    Connect
                  </button>
                </div>

                {connectingId === item.id && (
                  <form onSubmit={handleConnect} className="pt-2 border-t border-chrome-border space-y-2">
                    <input
                      type="text"
                      value={accountLabel}
                      onChange={(e) => setAccountLabel(e.target.value)}
                      placeholder="Account label (e.g., work@gmail.com)"
                      required
                      className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text outline-none"
                    />
                    {item.auth_type === 'webhook' ? (
                      <input
                        type="url"
                        value={endpointUrl}
                        onChange={(e) => setEndpointUrl(e.target.value)}
                        placeholder="n8n Webhook URL (https://...)"
                        className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text outline-none"
                      />
                    ) : (
                      <input
                        type="password"
                        value={secret}
                        onChange={(e) => setSecret(e.target.value)}
                        placeholder="OAuth Access Token / Bot Token (encrypted at rest)"
                        className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text outline-none"
                      />
                    )}
                    <label className="flex items-center gap-1.5 text-[11px] text-chrome-text-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requireApproval}
                        onChange={(e) => setRequireApproval(e.target.checked)}
                        className="accent-orbit-500"
                      />
                      Require approval before write/send actions
                    </label>
                    <button
                      type="submit"
                      className="w-full py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium"
                    >
                      Save Connection
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'events' && (
          <div className="space-y-2">
            {events.length === 0 ? (
              <p className="text-center py-8 text-xs text-chrome-text-secondary">
                No integration events logged yet.
              </p>
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className="bg-chrome-surface border border-chrome-border rounded p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-orbit-300">{ev.action_name}</span>
                    <span
                      className={clsx(
                        'text-[10px] px-1.5 py-0.5 rounded',
                        ev.status === 'succeeded'
                          ? 'bg-orbit-500/20 text-green-300'
                          : ev.status === 'awaiting_approval'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-red-500/20 text-red-300'
                      )}
                    >
                      {ev.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-chrome-text-secondary truncate">
                    {JSON.stringify(ev.details)}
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
