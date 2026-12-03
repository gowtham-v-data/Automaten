import { useEffect, useState } from 'react'
import { Clock, Play, Trash2, Plus, Zap, Mail, CheckCircle2, XCircle, Loader2, RefreshCw } from 'lucide-react'

import { API_BASE as API } from '@/lib/api'

interface Routine {
  id: string
  name: string
  description: string
  agent_id: string | null
  schedule_type: string
  schedule_expr: string
  action_prompt: string
  enabled: boolean
  last_run_at: number | null
  next_run_at: number | null
  last_status: string | null
  last_result: string | null
}

interface RoutineRun {
  id: string
  trigger_source: string
  status: string
  output_text: string
  started_at: number
  finished_at: number | null
}

interface AgentItem {
  id: string
  name: string
  avatar: string
}

export default function RoutinesPanel() {
  const [routines, setRoutines] = useState<Routine[]>([])
  const [agents, setAgents] = useState<AgentItem[]>([])
  const [showForm, setShowForm] = useState(false)
  const [runningId, setRunningId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [runs, setRuns] = useState<Record<string, RoutineRun[]>>({})

  // Form state
  const [name, setName] = useState('')
  const [agentId, setAgentId] = useState('')
  const [scheduleType, setScheduleType] = useState('daily')
  const [scheduleExpr, setScheduleExpr] = useState('09:00')
  const [actionPrompt, setActionPrompt] = useState('')

  // Trigger test state
  const [emailSubject, setEmailSubject] = useState('')
  const [triggerMsg, setTriggerMsg] = useState<string | null>(null)

  const load = async () => {
    try {
      const [rRes, aRes] = await Promise.all([
        fetch(`${API}/routines`).then((r) => r.json()),
        fetch(`${API}/agents`).then((r) => r.json()),
      ])
      setRoutines(rRes.routines || [])
      setAgents(aRes.agents || [])
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async () => {
    if (!name.trim() || !actionPrompt.trim()) return
    await fetch(`${API}/routines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        agent_id: agentId || null,
        schedule_type: scheduleType,
        schedule_expr: scheduleExpr.trim(),
        action_prompt: actionPrompt.trim(),
        enabled: true,
      }),
    })
    setName('')
    setActionPrompt('')
    setShowForm(false)
    await load()
  }

  const toggleEnabled = async (r: Routine) => {
    await fetch(`${API}/routines/${r.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !r.enabled }),
    })
    await load()
  }

  const runNow = async (id: string, background = false) => {
    setRunningId(id)
    try {
      await fetch(`${API}/routines/${id}/run?background=${background}`, { method: 'POST' })
      await load()
      await loadRuns(id)
    } finally {
      setRunningId(null)
    }
  }

  const loadRuns = async (id: string) => {
    const res = await fetch(`${API}/routines/${id}/runs`).then((r) => r.json())
    setRuns((prev) => ({ ...prev, [id]: res.runs || [] }))
  }

  const deleteRoutine = async (id: string) => {
    await fetch(`${API}/routines/${id}`, { method: 'DELETE' })
    await load()
  }

  const fireEmailTest = async () => {
    const res = await fetch(`${API}/routines/email-trigger`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: 'notifications@example.com',
        subject: emailSubject || 'Daily Digest',
        body: 'Incoming email trigger payload',
      }),
    }).then((r) => r.json())
    setTriggerMsg(`Triggered ${(res.triggered_routines || []).length} email routine(s).`)
    setTimeout(() => {
      setTriggerMsg(null)
      load()
    }, 2000)
  }

  const fireAppEvent = async (eventName: string) => {
    const res = await fetch(`${API}/routines/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_name: eventName, payload: { timestamp: Date.now() } }),
    }).then((r) => r.json())
    setTriggerMsg(`Triggered ${(res.triggered_routines || []).length} app-event routine(s).`)
    setTimeout(() => {
      setTriggerMsg(null)
      load()
    }, 2000)
  }

  return (
    <div className="p-3 space-y-3 text-xs text-chrome-text">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-semibold text-sm">
          <Clock size={15} className="text-orbit-400" />
          <span>Routines & Automation</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={load} className="p-1.5 rounded hover:bg-chrome-hover" title="Refresh">
            <RefreshCw size={13} />
          </button>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-orbit-600 hover:bg-orbit-500 text-white"
          >
            <Plus size={13} /> New
          </button>
        </div>
      </div>

      {showForm && (
        <div className="p-2.5 rounded border border-chrome-border bg-chrome-surface space-y-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Routine name (e.g. Morning Tech Briefing)"
            className="w-full px-2 py-1.5 rounded bg-chrome-bg border border-chrome-border outline-none"
          />
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={scheduleType}
              onChange={(e) => {
                const t = e.target.value
                setScheduleType(t)
                if (t === 'daily') setScheduleExpr('09:00')
                else if (t === 'hourly') setScheduleExpr('00')
                else if (t === 'interval') setScheduleExpr('30')
                else if (t === 'cron') setScheduleExpr('*/15 * * * *')
                else if (t === 'app_event') setScheduleExpr('on_tab_navigate')
                else if (t === 'email_trigger') setScheduleExpr('invoice')
              }}
              className="px-2 py-1.5 rounded bg-chrome-bg border border-chrome-border outline-none"
            >
              <option value="daily">Daily (HH:MM)</option>
              <option value="hourly">Hourly</option>
              <option value="interval">Periodic (minutes)</option>
              <option value="cron">Cron (5-field)</option>
              <option value="app_event">App-Event Trigger</option>
              <option value="email_trigger">Email-Triggered</option>
            </select>
            <input
              value={scheduleExpr}
              onChange={(e) => setScheduleExpr(e.target.value)}
              placeholder="09:00 / */15 * * * *"
              className="px-2 py-1.5 rounded bg-chrome-bg border border-chrome-border outline-none"
            />
          </div>
          <select
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
            className="w-full px-2 py-1.5 rounded bg-chrome-bg border border-chrome-border outline-none"
          >
            <option value="">Default Orbit AI</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.avatar} {a.name}
              </option>
            ))}
          </select>
          <textarea
            value={actionPrompt}
            onChange={(e) => setActionPrompt(e.target.value)}
            rows={3}
            placeholder="What should this routine do when triggered?"
            className="w-full px-2 py-1.5 rounded bg-chrome-bg border border-chrome-border outline-none"
          />
          <button
            onClick={handleCreate}
            className="w-full py-1.5 rounded bg-orbit-600 hover:bg-orbit-500 text-white font-medium"
          >
            Save Routine
          </button>
        </div>
      )}

      {/* Quick Event / Email Trigger Tester */}
      <div className="p-2 rounded border border-chrome-border bg-chrome-surface/60 space-y-1.5">
        <div className="text-[11px] font-medium text-chrome-text-secondary">Event & Email Triggers</div>
        <div className="flex gap-1">
          <button
            onClick={() => fireAppEvent('on_tab_navigate')}
            className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-chrome-hover hover:bg-chrome-active"
          >
            <Zap size={12} className="text-amber-400" /> Emit App Event
          </button>
          <button
            onClick={fireEmailTest}
            className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-chrome-hover hover:bg-chrome-active"
          >
            <Mail size={12} className="text-sky-400" /> Test Email Trigger
          </button>
        </div>
        <input
          value={emailSubject}
          onChange={(e) => setEmailSubject(e.target.value)}
          placeholder="Optional email subject filter (e.g. invoice)"
          className="w-full px-2 py-1 rounded bg-chrome-bg border border-chrome-border text-[11px] outline-none"
        />
        {triggerMsg && <div className="text-[11px] text-emerald-400">{triggerMsg}</div>}
      </div>

      {/* Routines List */}
      <div className="space-y-2">
        {routines.length === 0 && (
          <div className="text-center py-6 text-chrome-text-secondary">
            No routines yet. Create a daily, hourly, cron, app-event, or email-triggered routine.
          </div>
        )}
        {routines.map((r) => (
          <div key={r.id} className="p-2.5 rounded border border-chrome-border bg-chrome-surface space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-medium truncate">{r.name}</div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => toggleEnabled(r)}
                  className={`px-1.5 py-0.5 rounded text-[10px] ${
                    r.enabled ? 'bg-emerald-600/30 text-emerald-300' : 'bg-zinc-700 text-zinc-400'
                  }`}
                >
                  {r.enabled ? 'ON' : 'OFF'}
                </button>
                <button
                  onClick={() => runNow(r.id, false)}
                  disabled={runningId === r.id}
                  className="p-1 rounded hover:bg-chrome-hover text-orbit-400"
                  title="Run Now"
                >
                  {runningId === r.id ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                </button>
                <button
                  onClick={() => deleteRoutine(r.id)}
                  className="p-1 rounded hover:bg-chrome-hover text-red-400"
                  title="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            <div className="text-[11px] text-chrome-text-secondary flex items-center justify-between">
              <span>
                {r.schedule_type} • <code>{r.schedule_expr}</code>
              </span>
              {r.last_status && (
                <span className="flex items-center gap-1">
                  {r.last_status === 'completed' ? (
                    <CheckCircle2 size={11} className="text-emerald-400" />
                  ) : (
                    <XCircle size={11} className="text-red-400" />
                  )}
                  {r.last_status}
                </span>
              )}
            </div>
            <div className="text-[11px] text-chrome-text-secondary line-clamp-2">{r.action_prompt}</div>
            <button
              onClick={() => {
                const next = expandedId === r.id ? null : r.id
                setExpandedId(next)
                if (next) loadRuns(r.id)
              }}
              className="text-[11px] text-orbit-400 hover:underline"
            >
              {expandedId === r.id ? 'Hide execution logs' : 'View execution logs'}
            </button>
            {expandedId === r.id && (
              <div className="mt-1 space-y-1 border-t border-chrome-border pt-1.5 max-h-40 overflow-y-auto">
                {(runs[r.id] || []).length === 0 ? (
                  <div className="text-[11px] text-chrome-text-secondary">No runs recorded yet.</div>
                ) : (
                  (runs[r.id] || []).map((run) => (
                    <div key={run.id} className="p-1.5 rounded bg-chrome-bg text-[11px] space-y-0.5">
                      <div className="flex justify-between text-chrome-text-secondary">
                        <span>{run.trigger_source}</span>
                        <span>{run.status}</span>
                      </div>
                      <div className="whitespace-pre-wrap line-clamp-3">{run.output_text}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
