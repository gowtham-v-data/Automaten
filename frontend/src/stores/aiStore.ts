import { create } from 'zustand'
import type { BrowserAction } from '@shared/types'

import { API_BASE } from '@/lib/api'

export interface AIChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  page_url?: string | null
  page_title?: string | null
  created_at: number
}

export interface AITaskStep {
  id: string
  task_id: string
  step_number: number
  action_type: string
  action_payload: BrowserAction
  reason: string
  status: 'pending' | 'completed' | 'failed' | 'awaiting_approval'
  result_message?: string | null
  requires_approval: boolean
}

export interface AITask {
  id: string
  instruction: string
  status: 'running' | 'paused' | 'cancelled' | 'completed' | 'failed' | 'awaiting_approval'
  summary?: string | null
  error?: string | null
  max_steps: number
  steps: AITaskStep[]
}

export interface ModelConfigItem {
  id: string
  name: string
  provider: string
  model: string
  endpoint: string
  api_key: string
  has_api_key?: boolean
  temperature: number
  is_default: boolean
}

export interface HealingEvent {
  error_id: string
  task_id?: string | null
  failure_category: string
  error_message: string
  page_url?: string | null
  created_at: number
  root_cause?: string | null
  strategy?: string | null
  confidence?: number | null
  attempt_id?: string | null
  attempt_number?: number | null
  recovery_action?: BrowserAction | null
  recovery_status?: string | null
  outcome_message?: string | null
}

interface AIState {
  backendOnline: boolean
  messages: AIChatMessage[]
  chatLoading: boolean
  chatError: string | null
  includePageContext: boolean
  activeTask: AITask | null
  pendingApproval: { taskId: string; stepId: string; action: BrowserAction } | null
  taskLoading: boolean
  taskError: string | null
  modelConfigs: ModelConfigItem[]
  modelTestResult: string | null
  healingEvents: HealingEvent[]

  checkBackend: () => Promise<void>
  loadHealingHistory: () => Promise<void>
  setIncludePageContext: (val: boolean) => void
  loadChatHistory: () => Promise<void>
  clearChatHistory: () => Promise<void>
  sendChatMessage: (text: string) => Promise<void>
  summarizeCurrentPage: () => Promise<void>

  startTask: (instruction: string) => Promise<void>
  pauseTask: () => Promise<void>
  resumeTask: () => Promise<void>
  cancelTask: () => Promise<void>
  approvePendingAction: (approved: boolean) => Promise<void>

  loadModelConfigs: () => Promise<void>
  saveModelConfig: (cfg: {
    name: string
    provider: string
    model: string
    endpoint: string
    api_key: string
    temperature: number
  }) => Promise<boolean>
  testModelConnection: (cfg: {
    provider: string
    model: string
    endpoint: string
    api_key: string
  }) => Promise<void>
}

export const useAIStore = create<AIState>((set, get) => ({
  backendOnline: false,
  messages: [],
  chatLoading: false,
  chatError: null,
  includePageContext: true,
  activeTask: null,
  pendingApproval: null,
  taskLoading: false,
  taskError: null,
  modelConfigs: [],
  modelTestResult: null,
  healingEvents: [],

  checkBackend: async () => {
    try {
      const status = await window.orbit.ai.getBackendStatus()
      set({ backendOnline: status.running })
    } catch {
      set({ backendOnline: false })
    }
  },

  loadHealingHistory: async () => {
    try {
      const res = await fetch(`${API_BASE}/self-healing/history`)
      if (!res.ok) return
      const data = await res.json()
      set({ healingEvents: data.events || [] })
    } catch {
      // ignore
    }
  },

  setIncludePageContext: (val) => set({ includePageContext: val }),

  loadChatHistory: async () => {
    try {
      const res = await fetch(`${API_BASE}/chat/history`)
      if (!res.ok) return
      const data = await res.json()
      set({ messages: data.messages || [], backendOnline: true })
    } catch {
      set({ backendOnline: false })
    }
  },

  clearChatHistory: async () => {
    try {
      await fetch(`${API_BASE}/chat/history`, { method: 'DELETE' })
      set({ messages: [], chatError: null })
    } catch (err) {
      set({ chatError: err instanceof Error ? err.message : 'Failed to clear history' })
    }
  },

  sendChatMessage: async (text) => {
    if (!text.trim()) return
    set({ chatLoading: true, chatError: null })

    const tempUser: AIChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      created_at: Date.now()
    }
    set((s) => ({ messages: [...s.messages, tempUser] }))

    try {
      const pageContext = get().includePageContext
        ? await window.orbit.page.getContext()
        : null

      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim(), page_context: pageContext })
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || `Backend error (${res.status})`)
      }

      const data = await res.json()
      set((s) => ({
        backendOnline: true,
        messages: [
          ...s.messages.filter((m) => m.id !== tempUser.id),
          data.user_message,
          data.assistant_message
        ]
      }))
    } catch (err) {
      set({
        chatError: err instanceof Error ? err.message : 'Failed to send message'
      })
    } finally {
      set({ chatLoading: false })
    }
  },

  summarizeCurrentPage: async () => {
    set({ chatLoading: true, chatError: null })
    try {
      const pageContext = await window.orbit.page.getContext()
      if (!pageContext || !pageContext.url || pageContext.url === 'orbit://newtab') {
        throw new Error('Open a webpage first to summarize it.')
      }

      const res = await fetch(`${API_BASE}/chat/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page_context: pageContext })
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || `Backend error (${res.status})`)
      }

      await get().loadChatHistory()
    } catch (err) {
      set({
        chatError: err instanceof Error ? err.message : 'Failed to summarize page'
      })
    } finally {
      set({ chatLoading: false })
    }
  },

  startTask: async (instruction) => {
    if (!instruction.trim()) return
    set({ taskLoading: true, taskError: null, pendingApproval: null })

    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction: instruction.trim(), max_steps: 15 })
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || `Failed to create task (${res.status})`)
      }
      const task: AITask = await res.json()
      set({ activeTask: task, backendOnline: true })
      await runTaskLoop(get, set, task.id)
    } catch (err) {
      set({
        taskError: err instanceof Error ? err.message : 'Task failed',
        taskLoading: false
      })
    }
  },

  pauseTask: async () => {
    const task = get().activeTask
    if (!task) return
    const res = await fetch(`${API_BASE}/tasks/${task.id}/pause`, { method: 'POST' })
    if (res.ok) {
      set({ activeTask: await res.json(), taskLoading: false })
    }
  },

  resumeTask: async () => {
    const task = get().activeTask
    if (!task) return
    set({ taskLoading: true, taskError: null })
    const res = await fetch(`${API_BASE}/tasks/${task.id}/resume`, { method: 'POST' })
    if (res.ok) {
      set({ activeTask: await res.json() })
      await runTaskLoop(get, set, task.id)
    } else {
      set({ taskLoading: false })
    }
  },

  cancelTask: async () => {
    const task = get().activeTask
    if (!task) return
    const res = await fetch(`${API_BASE}/tasks/${task.id}/cancel`, { method: 'POST' })
    if (res.ok) {
      set({ activeTask: await res.json(), pendingApproval: null, taskLoading: false })
    }
  },

  approvePendingAction: async (approved) => {
    const pending = get().pendingApproval
    if (!pending) return

    set({ pendingApproval: null, taskLoading: true })

    if (!approved) {
      await fetch(`${API_BASE}/tasks/${pending.taskId}/action-result`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step_id: pending.stepId,
          success: false,
          message: 'User rejected sensitive action.'
        })
      })
      await get().cancelTask()
      return
    }

    const result = await window.orbit.page.executeAction(pending.action)
    const res = await fetch(`${API_BASE}/tasks/${pending.taskId}/action-result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        step_id: pending.stepId,
        success: result.success,
        message: result.message
      })
    })
    if (res.ok) {
      set({ activeTask: await res.json() })
      await runTaskLoop(get, set, pending.taskId)
    } else {
      set({ taskLoading: false })
    }
  },

  loadModelConfigs: async () => {
    try {
      const res = await fetch(`${API_BASE}/models/configurations`)
      if (!res.ok) return
      const data = await res.json()
      set({ modelConfigs: data.configurations || [], backendOnline: true })
    } catch {
      set({ backendOnline: false })
    }
  },

  saveModelConfig: async (cfg) => {
    try {
      const res = await fetch(`${API_BASE}/models/configurations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...cfg, is_default: true })
      })
      if (!res.ok) return false
      await get().loadModelConfigs()
      set({ modelTestResult: 'Saved as default model configuration.' })
      return true
    } catch {
      return false
    }
  },

  testModelConnection: async (cfg) => {
    set({ modelTestResult: 'Testing connection...' })
    try {
      const res = await fetch(`${API_BASE}/models/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg)
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        set({ modelTestResult: `Error: ${data.detail || res.status}` })
        return
      }
      set({ modelTestResult: `Connected! Model replied: ${data.reply}` })
    } catch (err) {
      set({ modelTestResult: `Error: ${err instanceof Error ? err.message : 'Request failed'}` })
    }
  }
}))

async function runTaskLoop(
  get: () => AIState,
  set: (partial: Partial<AIState>) => void,
  taskId: string
): Promise<void> {
  try {
    while (true) {
      const current = get().activeTask
      if (!current || current.id !== taskId) break
      if (current.status === 'paused' || current.status === 'cancelled' || current.status === 'completed' || current.status === 'failed') {
        break
      }

      const pageContext = await window.orbit.page.getContext()
      const stepRes = await fetch(`${API_BASE}/tasks/${taskId}/step`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page_context: pageContext })
      })

      if (!stepRes.ok) {
        const errData = await stepRes.json().catch(() => ({}))
        throw new Error(errData.detail || `Step planning failed (${stepRes.status})`)
      }

      const stepData = await stepRes.json()
      const updatedTask: AITask = stepData.task
      const action: BrowserAction | null = stepData.action
      const stepId: string | undefined = stepData.step_id

      set({ activeTask: updatedTask })

      if (!action || action.type === 'done') {
        break
      }

      if (action.requiresApproval && stepId) {
        set({
          pendingApproval: { taskId, stepId, action },
          taskLoading: false
        })
        return
      }

      let execResult = await window.orbit.page.executeAction(action)

      // Phase 6: Self-healing automatic diagnosis & recovery on failure
      if (!execResult.success && stepId) {
        try {
          const freshCtx = await window.orbit.page.getContext()
          const healRes = await fetch(`${API_BASE}/self-healing/diagnose-and-recover`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              task_id: taskId,
              step_id: stepId,
              action,
              error_message: execResult.message,
              page_context: freshCtx
            })
          })
          if (healRes.ok) {
            const healData = await healRes.json()
            if (healData.recoverable && healData.recovery_action && healData.attempt_id) {
              const recResult = await window.orbit.page.executeAction(healData.recovery_action)
              await fetch(`${API_BASE}/self-healing/record-outcome`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  attempt_id: healData.attempt_id,
                  success: recResult.success,
                  message: recResult.message
                })
              })
              if (recResult.success) {
                execResult = {
                  success: true,
                  message: `Self-healed (${healData.failure_category}): ${recResult.message}`
                }
              }
            }
            await get().loadHealingHistory()
          }
        } catch {
          // Keep original execResult if self-healing call fails
        }
      }

      if (stepId) {
        const resultRes = await fetch(`${API_BASE}/tasks/${taskId}/action-result`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            step_id: stepId,
            success: execResult.success,
            message: execResult.message
          })
        })
        if (resultRes.ok) {
          set({ activeTask: await resultRes.json() })
        }
      }
    }
  } catch (err) {
    set({
      taskError: err instanceof Error ? err.message : 'Task execution error'
    })
  } finally {
    set({ taskLoading: false })
  }
}
