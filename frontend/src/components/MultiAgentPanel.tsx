import { API_BASE } from '@/lib/api'
import { useEffect, useState } from 'react'
import {
  Play, Square, Loader2, CheckCircle2, AlertTriangle,
  Network, MessageSquareCode, FileText, ChevronDown, ChevronRight, Wand2
} from 'lucide-react'
import clsx from 'clsx'
import { useOrchestrationStore } from '@/stores/orchestrationStore'
import MarkdownContent from '@/components/MarkdownContent'

type ViewTab = 'steps' | 'messages' | 'report'

export default function MultiAgentPanel() {
  const [goal, setGoal] = useState('')
  const [improving, setImproving] = useState(false)
  const [includePage, setIncludePage] = useState(true)
  const [viewTab, setViewTab] = useState<ViewTab>('steps')
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({})

  const runs = useOrchestrationStore((s) => s.runs)
  const activeRun = useOrchestrationStore((s) => s.activeRun)
  const loading = useOrchestrationStore((s) => s.loading)
  const error = useOrchestrationStore((s) => s.error)
  const loadRuns = useOrchestrationStore((s) => s.loadRuns)
  const selectRun = useOrchestrationStore((s) => s.selectRun)
  const startRun = useOrchestrationStore((s) => s.startRun)
  const pollRun = useOrchestrationStore((s) => s.pollRun)
  const cancelRun = useOrchestrationStore((s) => s.cancelRun)

  useEffect(() => {
    loadRuns()
  }, [loadRuns])

  useEffect(() => {
    if (!activeRun || activeRun.status !== 'running') return
    const timer = setInterval(() => {
      pollRun(activeRun.id)
    }, 1500)
    return () => clearInterval(timer)
  }, [activeRun?.id, activeRun?.status, pollRun])

  useEffect(() => {
    if (activeRun?.status === 'completed' && activeRun.final_report) {
      setViewTab('report')
    }
  }, [activeRun?.status, activeRun?.final_report])

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault()
    if (!goal.trim() || loading || activeRun?.status === 'running') return
    setViewTab('steps')
    startRun(goal, includePage)
  }

  const toggleStep = (key: string) => {
    setExpandedSteps((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="flex flex-col h-full">
      {/* Goal Form */}
      <form onSubmit={handleStart} className="p-3 border-b border-chrome-border space-y-2">
        <textarea
          rows={2}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Multi-agent goal (e.g., 'Compare 5 vector databases and generate a verified report')"
          className="w-full p-2 bg-chrome-surface border border-chrome-border focus:border-orbit-500 rounded-lg text-xs text-chrome-text outline-none resize-none placeholder:text-chrome-text-secondary"
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!goal.trim() || improving}
              onClick={async () => {
                setImproving(true)
                try {
                  const res = await fetch(`${API_BASE}/chat/improve-prompt`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ prompt: goal, framework: 'research' })
                  })
                  if (res.ok) {
                    const data = await res.json()
                    if (data.improved_prompt) setGoal(data.improved_prompt)
                  }
                } finally {
                  setImproving(false)
                }
              }}
              className="flex items-center gap-1 px-2 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-orbit-300 text-xs disabled:opacity-40"
              title="Improve goal using Research framework"
            >
              {improving ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
              Improve
            </button>
            <button
              type="submit"
              disabled={!goal.trim() || loading || activeRun?.status === 'running'}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium disabled:opacity-40"
            >
              <Play size={12} />
              Orchestrate
            </button>
            {activeRun?.status === 'running' && (
              <button
                type="button"
                onClick={() => cancelRun(activeRun.id)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-red-600/20 hover:bg-red-600/30 text-red-300 text-xs"
              >
                <Square size={12} /> Cancel
              </button>
            )}
          </div>

          <label className="flex items-center gap-1.5 text-[11px] text-chrome-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={includePage}
              onChange={(e) => setIncludePage(e.target.checked)}
              className="accent-orbit-500"
            />
            Page
          </label>
        </div>

        {/* Recent runs selector */}
        {runs.length > 0 && (
          <select
            value={activeRun?.id || ''}
            onChange={(e) => e.target.value && selectRun(e.target.value)}
            className="w-full h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none"
          >
            <option value="">Select a previous run...</option>
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                [{r.status}] {r.goal.slice(0, 48)}
              </option>
            ))}
          </select>
        )}
      </form>

      {/* Sub-tabs */}
      {activeRun && (
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-chrome-border bg-chrome-surface/40">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'steps', label: `Steps (${activeRun.steps.length})`, icon: Network },
                { id: 'messages', label: `A2A (${activeRun.messages.length})`, icon: MessageSquareCode },
                { id: 'report', label: 'Report', icon: FileText }
              ] as const
            ).map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  onClick={() => setViewTab(t.id)}
                  className={clsx(
                    'flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors',
                    viewTab === t.id
                      ? 'bg-orbit-600 text-white'
                      : 'text-chrome-text-secondary hover:bg-chrome-hover hover:text-chrome-text'
                  )}
                >
                  <Icon size={11} />
                  {t.label}
                </button>
              )
            })}
          </div>

          <span
            className={clsx(
              'text-[11px] capitalize font-medium',
              activeRun.status === 'completed'
                ? 'text-green-400'
                : activeRun.status === 'failed'
                  ? 'text-red-400'
                  : activeRun.status === 'running'
                    ? 'text-orbit-400'
                    : 'text-chrome-text-secondary'
            )}
          >
            {activeRun.status}
          </span>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {error && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-xs text-red-300">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!activeRun && !error && (
          <div className="text-center py-10 px-4 text-xs text-chrome-text-secondary space-y-1">
            <Network size={28} className="mx-auto mb-2 text-orbit-400 opacity-80" />
            <p className="font-medium text-chrome-text">LangGraph Multi-Agent Orchestrator</p>
            <p>
              Coordinates Planner, Research, Browser, Verification, Data, and Reporting agents in parallel &amp; sequential waves.
            </p>
          </div>
        )}

        {activeRun && viewTab === 'steps' && (
          <div className="space-y-2">
            {activeRun.status === 'running' && activeRun.steps.length === 0 && (
              <div className="flex items-center gap-2 text-xs text-chrome-text-secondary py-4 justify-center">
                <Loader2 size={14} className="animate-spin text-orbit-400" />
                Planner Agent is decomposing the goal...
              </div>
            )}

            {activeRun.steps.map((step) => {
              const isOpen = !!expandedSteps[step.step_key]
              return (
                <div
                  key={step.id}
                  className="bg-chrome-surface border border-chrome-border rounded-lg p-2.5 space-y-1.5"
                >
                  <button
                    onClick={() => toggleStep(step.step_key)}
                    className="w-full flex items-center justify-between text-left gap-2"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                      <span className="px-1.5 py-0.5 rounded bg-orbit-600/20 text-orbit-300 text-[10px] uppercase font-semibold shrink-0">
                        {step.agent_role}
                      </span>
                      <span className="text-xs font-medium text-chrome-text truncate">
                        {step.title}
                      </span>
                    </div>
                    <span className="shrink-0">
                      {step.status === 'running' && (
                        <Loader2 size={12} className="animate-spin text-orbit-400" />
                      )}
                      {step.status === 'completed' && (
                        <CheckCircle2 size={12} className="text-green-400" />
                      )}
                      {step.status === 'failed' && (
                        <AlertTriangle size={12} className="text-red-400" />
                      )}
                      {step.status === 'pending' && (
                        <span className="text-[10px] text-chrome-text-secondary">pending</span>
                      )}
                    </span>
                  </button>

                  {step.depends_on.length > 0 && (
                    <p className="text-[10px] text-chrome-text-secondary pl-4">
                      Depends on: {step.depends_on.join(', ')}
                    </p>
                  )}

                  {isOpen && step.output && (
                    <div className="pt-2 border-t border-chrome-border/60">
                      <MarkdownContent content={step.output} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {activeRun && viewTab === 'messages' && (
          <div className="space-y-2">
            {activeRun.messages.map((msg) => (
              <div
                key={msg.id}
                className="bg-chrome-surface border border-chrome-border rounded-lg p-2.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-orbit-300">
                    {msg.sender_agent} → {msg.receiver_agent}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-chrome-bg text-[10px] text-chrome-text-secondary">
                    {msg.message_type}
                  </span>
                </div>
                <p className="text-[11px] text-chrome-text-secondary break-words">
                  {JSON.stringify(msg.payload)}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeRun && viewTab === 'report' && (
          <div>
            {activeRun.final_report ? (
              <div className="bg-chrome-surface border border-chrome-border rounded-lg p-3">
                <MarkdownContent content={activeRun.final_report} />
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-chrome-text-secondary py-8 justify-center">
                {activeRun.status === 'running' ? (
                  <>
                    <Loader2 size={14} className="animate-spin text-orbit-400" />
                    Waiting for Reporting Agent to synthesize final report...
                  </>
                ) : (
                  'No final report generated.'
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
