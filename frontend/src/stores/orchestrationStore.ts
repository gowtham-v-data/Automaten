import { create } from 'zustand'

import { API_BASE } from '@/lib/api'

export interface OrchestrationStep {
  id: string
  run_id: string
  step_key: string
  agent_role: string
  title: string
  instruction: string
  depends_on: string[]
  status: 'pending' | 'running' | 'completed' | 'failed'
  output?: string | null
  error?: string | null
}

export interface A2AMessage {
  id: string
  run_id: string
  sender_agent: string
  receiver_agent: string
  message_type: string
  payload: Record<string, unknown>
  priority: string
  status: string
  created_at: number
}

export interface OrchestrationRun {
  id: string
  goal: string
  status: 'running' | 'completed' | 'failed' | 'cancelled'
  final_report?: string | null
  error?: string | null
  created_at: number
  updated_at: number
  steps: OrchestrationStep[]
  messages: A2AMessage[]
}

interface OrchestrationState {
  runs: Pick<OrchestrationRun, 'id' | 'goal' | 'status' | 'created_at'>[]
  activeRun: OrchestrationRun | null
  loading: boolean
  error: string | null

  loadRuns: () => Promise<void>
  selectRun: (runId: string) => Promise<void>
  startRun: (goal: string, includePage: boolean) => Promise<void>
  pollRun: (runId: string) => Promise<void>
  cancelRun: (runId: string) => Promise<void>
}

export const useOrchestrationStore = create<OrchestrationState>((set, get) => ({
  runs: [],
  activeRun: null,
  loading: false,
  error: null,

  loadRuns: async () => {
    try {
      const res = await fetch(`${API_BASE}/orchestration/runs`)
      if (!res.ok) return
      const data = await res.json()
      set({ runs: data.runs || [] })
    } catch {
      // ignore
    }
  },

  selectRun: async (runId) => {
    try {
      const res = await fetch(`${API_BASE}/orchestration/runs/${runId}`)
      if (!res.ok) return
      const run: OrchestrationRun = await res.json()
      set({ activeRun: run, error: run.error || null })
    } catch {
      // ignore
    }
  },

  startRun: async (goal, includePage) => {
    if (!goal.trim()) return
    set({ loading: true, error: null })
    try {
      const pageContext = includePage ? await window.orbit.page.getContext() : null
      const res = await fetch(`${API_BASE}/orchestration/runs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: goal.trim(), page_context: pageContext })
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Failed to start run (${res.status})`)
      }
      const run: OrchestrationRun = await res.json()
      set({ activeRun: run })
      await get().loadRuns()
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Failed to start orchestration' })
    } finally {
      set({ loading: false })
    }
  },

  pollRun: async (runId) => {
    try {
      const res = await fetch(`${API_BASE}/orchestration/runs/${runId}`)
      if (!res.ok) return
      const run: OrchestrationRun = await res.json()
      set({ activeRun: run, error: run.error || null })
      if (run.status !== 'running') {
        await get().loadRuns()
      }
    } catch {
      // ignore
    }
  },

  cancelRun: async (runId) => {
    try {
      const res = await fetch(`${API_BASE}/orchestration/runs/${runId}/cancel`, { method: 'POST' })
      if (res.ok) {
        set({ activeRun: await res.json() })
        await get().loadRuns()
      }
    } catch {
      // ignore
    }
  }
}))
