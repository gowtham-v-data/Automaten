import { API_BASE } from '@/lib/api'
import { useEffect, useState, useRef } from 'react'
import {
  Sparkles, Send, FileText, Play, Pause, Square, CheckCircle2,
  AlertTriangle, Loader2, Trash2, Bot, Cpu, ShieldAlert, Wrench, Paperclip, X, Wand2
} from 'lucide-react'
import clsx from 'clsx'
import { useAIStore } from '@/stores/aiStore'
import MarkdownContent from '@/components/MarkdownContent'
import CloverBuddy, { detectPromptMood, type BuddyMood } from '@/components/CloverBuddy'

type SubTab = 'chat' | 'tasks' | 'healing' | 'models'

export default function AIAssistantPanel() {
  const [subTab, setSubTab] = useState<SubTab>('chat')
  const backendOnline = useAIStore((s) => s.backendOnline)
  const chatLoading = useAIStore((s) => s.chatLoading)
  const taskLoading = useAIStore((s) => s.taskLoading)
  const chatError = useAIStore((s) => s.chatError)
  const taskError = useAIStore((s) => s.taskError)
  const messages = useAIStore((s) => s.messages)
  const checkBackend = useAIStore((s) => s.checkBackend)
  const loadChatHistory = useAIStore((s) => s.loadChatHistory)
  const loadModelConfigs = useAIStore((s) => s.loadModelConfigs)

  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || ''
  const buddyMood: BuddyMood =
    chatError || taskError
      ? 'sad'
      : chatLoading || taskLoading
        ? 'thinking'
        : lastUserMsg
          ? detectPromptMood(lastUserMsg)
          : backendOnline
            ? 'happy'
            : 'idle'

  useEffect(() => {
    checkBackend()
    loadChatHistory()
    loadModelConfigs()
    const timer = setInterval(checkBackend, 8000)
    return () => clearInterval(timer)
  }, [checkBackend, loadChatHistory, loadModelConfigs])

  return (
    <div className="flex flex-col h-full">
      {/* Sub-navigation + backend status */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-chrome-border bg-chrome-surface/40">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'chat', label: 'Chat', icon: Sparkles },
              { id: 'tasks', label: 'Tasks', icon: Bot },
              { id: 'healing', label: 'Healing', icon: Wrench },
              { id: 'models', label: 'Models', icon: Cpu }
            ] as const
          ).map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={clsx(
                  'flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors',
                  subTab === t.id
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

        <span
          className={clsx(
            'flex items-center gap-1 text-[11px]',
            backendOnline ? 'text-green-400' : 'text-amber-400'
          )}
          title={backendOnline ? 'FastAPI backend connected (:8000)' : 'AI backend offline'}
        >
          <span
            className={clsx(
              'w-1.5 h-1.5 rounded-full',
              backendOnline ? 'bg-green-400' : 'bg-amber-400'
            )}
          />
          {backendOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      {/* Interactive Clover Buddy Toy */}
      <div className="px-3 py-2 border-b border-chrome-border bg-gradient-to-r from-emerald-50/70 via-white to-sky-50/60 transition-all duration-300">
        <CloverBuddy mood={buddyMood} size={44} />
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {subTab === 'chat' && <ChatTab />}
        {subTab === 'tasks' && <TasksTab />}
        {subTab === 'healing' && <HealingTab />}
        {subTab === 'models' && <ModelsTab />}
      </div>
    </div>
  )
}

function ChatTab() {
  const [input, setInput] = useState('')
  const [attachedFile, setAttachedFile] = useState<{ name: string; content: string } | null>(null)
  const messages = useAIStore((s) => s.messages)
  const chatLoading = useAIStore((s) => s.chatLoading)
  const chatError = useAIStore((s) => s.chatError)
  const includePageContext = useAIStore((s) => s.includePageContext)
  const setIncludePageContext = useAIStore((s) => s.setIncludePageContext)
  const sendChatMessage = useAIStore((s) => s.sendChatMessage)
  const summarizeCurrentPage = useAIStore((s) => s.summarizeCurrentPage)
  const clearChatHistory = useAIStore((s) => s.clearChatHistory)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, chatLoading])

  const handleAttachFile = async () => {
    try {
      const file = await window.orbit.files.pickAndRead()
      if (file) {
        setAttachedFile({ name: file.name, content: file.content.slice(0, 6000) })
      }
    } catch {
      // ignore
    }
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if ((!input.trim() && !attachedFile) || chatLoading) return
    const msg = attachedFile
      ? `${input.trim() || 'Analyze this attached file:'}\n\n[Attached File: ${attachedFile.name}]\n\`\`\`\n${attachedFile.content}\n\`\`\``
      : input
    setInput('')
    setAttachedFile(null)
    sendChatMessage(msg)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Quick actions bar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-chrome-border gap-2">
        <button
          onClick={summarizeCurrentPage}
          disabled={chatLoading}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text transition-colors disabled:opacity-50"
        >
          <FileText size={12} className="text-orbit-400" />
          Summarize Page
        </button>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-[11px] text-chrome-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={includePageContext}
              onChange={(e) => setIncludePageContext(e.target.checked)}
              className="accent-orbit-500"
            />
            Page context
          </label>
          {messages.length > 0 && (
            <button
              onClick={clearChatHistory}
              className="p-1 rounded hover:bg-chrome-hover text-chrome-text-secondary"
              title="Clear chat"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4 text-chrome-text-secondary">
            <Sparkles size={28} className="mb-2 text-orbit-400 opacity-80" />
            <p className="text-xs font-medium text-chrome-text mb-1">
              Orbit AI Browser Assistant
            </p>
            <p className="text-xs">
              Ask questions about the current webpage, summarize articles, or switch to the Tasks tab to run autonomous browser actions.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={clsx(
                'rounded-lg px-3 py-2 text-xs break-words',
                m.role === 'user'
                  ? 'bg-orbit-600/25 border border-orbit-500/30 text-chrome-text ml-6 whitespace-pre-wrap'
                  : 'bg-chrome-surface border border-chrome-border text-chrome-text mr-2'
              )}
            >
              {m.role === 'assistant' ? <MarkdownContent content={m.content} /> : m.content}
            </div>
          ))
        )}

        {chatLoading && (
          <div className="flex items-center gap-2 text-xs text-chrome-text-secondary px-2">
            <Loader2 size={13} className="animate-spin text-orbit-400" />
            Thinking...
          </div>
        )}

        {chatError && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-xs text-red-300">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{chatError}</span>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 border-t border-chrome-border space-y-1.5">
        {attachedFile && (
          <div className="flex items-center justify-between px-2 py-1 rounded bg-orbit-600/20 border border-orbit-500/30 text-[11px] text-orbit-200">
            <span className="truncate">Attached: {attachedFile.name}</span>
            <button type="button" onClick={() => setAttachedFile(null)} className="ml-2 hover:text-white">
              <X size={11} />
            </button>
          </div>
        )}
        <div className="flex items-center gap-1.5 bg-chrome-surface border border-chrome-border focus-within:border-orbit-500 rounded-lg px-2 py-1.5">
          <button
            type="button"
            onClick={handleAttachFile}
            className="p-1 rounded hover:bg-chrome-hover text-chrome-text-secondary"
            title="Attach local file"
          >
            <Paperclip size={13} />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about this page or attached file..."
            className="flex-1 bg-transparent text-xs text-chrome-text outline-none placeholder:text-chrome-text-secondary"
          />
          <button
            type="submit"
            disabled={(!input.trim() && !attachedFile) || chatLoading}
            className="p-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white disabled:opacity-40 transition-colors"
            title="Send"
          >
            <Send size={12} />
          </button>
        </div>
      </form>
    </div>
  )
}

function TasksTab() {
  const [instruction, setInstruction] = useState('')
  const [framework, setFramework] = useState<'browser_task' | 'costar' | 'risen' | 'research'>('browser_task')
  const [improving, setImproving] = useState(false)
  const activeTask = useAIStore((s) => s.activeTask)
  const pendingApproval = useAIStore((s) => s.pendingApproval)
  const taskLoading = useAIStore((s) => s.taskLoading)
  const taskError = useAIStore((s) => s.taskError)
  const startTask = useAIStore((s) => s.startTask)
  const pauseTask = useAIStore((s) => s.pauseTask)
  const resumeTask = useAIStore((s) => s.resumeTask)
  const cancelTask = useAIStore((s) => s.cancelTask)
  const approvePendingAction = useAIStore((s) => s.approvePendingAction)

  const handleImprove = async () => {
    if (!instruction.trim() || improving) return
    setImproving(true)
    try {
      const res = await fetch(`${API_BASE}/chat/improve-prompt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: instruction, framework })
      })
      if (res.ok) {
        const data = await res.json()
        if (data.improved_prompt) setInstruction(data.improved_prompt)
      }
    } finally {
      setImproving(false)
    }
  }

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault()
    if (!instruction.trim() || taskLoading) return
    startTask(instruction)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Task input */}
      <form onSubmit={handleStart} className="p-3 border-b border-chrome-border space-y-2">
        <textarea
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="Describe a browser task (e.g., 'Go to wikipedia.org and search for Alan Turing')"
          rows={3}
          className="w-full p-2 bg-chrome-surface border border-chrome-border focus:border-orbit-500 rounded-lg text-xs text-chrome-text outline-none resize-none placeholder:text-chrome-text-secondary"
        />
        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value={framework}
            onChange={(e) => setFramework(e.target.value as typeof framework)}
            className="h-7 px-1.5 bg-chrome-surface border border-chrome-border rounded text-[11px] text-chrome-text outline-none"
            title="Prompt engineering framework"
          >
            <option value="browser_task">Browser Task</option>
            <option value="costar">CO-STAR</option>
            <option value="risen">RISEN</option>
            <option value="research">Research</option>
          </select>
          <button
            type="button"
            onClick={handleImprove}
            disabled={!instruction.trim() || improving}
            className="flex items-center gap-1 px-2 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-orbit-300 text-xs disabled:opacity-40"
            title="Rewrite prompt using selected framework"
          >
            {improving ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
            Improve
          </button>
          <button
            type="submit"
            disabled={!instruction.trim() || taskLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium disabled:opacity-40 transition-colors"
          >
            <Play size={12} />
            Run Task
          </button>

          {activeTask?.status === 'running' && (
            <button
              type="button"
              onClick={pauseTask}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs"
            >
              <Pause size={12} /> Pause
            </button>
          )}

          {activeTask?.status === 'paused' && (
            <button
              type="button"
              onClick={resumeTask}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs"
            >
              <Play size={12} /> Resume
            </button>
          )}

          {activeTask && (activeTask.status === 'running' || activeTask.status === 'paused' || activeTask.status === 'awaiting_approval') && (
            <button
              type="button"
              onClick={cancelTask}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-red-600/20 hover:bg-red-600/30 text-red-300 text-xs"
            >
              <Square size={12} /> Cancel
            </button>
          )}
        </div>
      </form>

      {/* Sensitive Action Approval Banner */}
      {pendingApproval && (
        <div className="m-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <ShieldAlert size={14} />
            Approval Required for Sensitive Action
          </div>
          <p className="text-xs text-chrome-text">
            Action: <code className="px-1 bg-chrome-bg rounded">{pendingApproval.action.type}</code>
          </p>
          {pendingApproval.action.reason && (
            <p className="text-xs text-chrome-text-secondary">{pendingApproval.action.reason}</p>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => approvePendingAction(true)}
              className="px-3 py-1 rounded bg-green-600 hover:bg-green-700 text-white text-xs"
            >
              Approve
            </button>
            <button
              onClick={() => approvePendingAction(false)}
              className="px-3 py-1 rounded bg-red-600/30 hover:bg-red-600/50 text-red-200 text-xs"
            >
              Reject
            </button>
          </div>
        </div>
      )}

      {/* Task Monitor */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {taskError && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-2.5 text-xs text-red-300">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{taskError}</span>
          </div>
        )}

        {activeTask && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-chrome-text">Execution Steps</span>
              <span className="px-2 py-0.5 rounded-full bg-chrome-surface border border-chrome-border text-[11px] capitalize">
                {activeTask.status.replace('_', ' ')}
              </span>
            </div>

            {activeTask.steps.map((step) => (
              <div
                key={step.id}
                className="bg-chrome-surface border border-chrome-border rounded-lg p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-orbit-400">
                    #{step.step_number} · {step.action_type}
                  </span>
                  <span className="text-[11px] text-chrome-text-secondary capitalize">
                    {step.status}
                  </span>
                </div>
                {step.reason && (
                  <p className="text-xs text-chrome-text">{step.reason}</p>
                )}
                {step.result_message && (
                  <p className="text-[11px] text-chrome-text-secondary">{step.result_message}</p>
                )}
              </div>
            ))}

            {taskLoading && (
              <div className="flex items-center gap-2 text-xs text-chrome-text-secondary py-1">
                <Loader2 size={13} className="animate-spin text-orbit-400" />
                Planning & executing next step...
              </div>
            )}

            {activeTask.summary && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-medium text-green-300">
                  <CheckCircle2 size={14} />
                  Result
                </div>
                <MarkdownContent content={activeTask.summary} />
              </div>
            )}
          </div>
        )}

        {!activeTask && !taskError && (
          <div className="text-center py-10 text-xs text-chrome-text-secondary">
            Enter a natural-language task above to let Orbit navigate, read, click, and extract data from web pages.
          </div>
        )}
      </div>
    </div>
  )
}

function HealingTab() {
  const healingEvents = useAIStore((s) => s.healingEvents)
  const loadHealingHistory = useAIStore((s) => s.loadHealingHistory)

  useEffect(() => {
    loadHealingHistory()
  }, [loadHealingHistory])

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-chrome-text uppercase tracking-wider">
          Self-Healing Audit Log
        </h3>
        <button
          onClick={loadHealingHistory}
          className="text-[11px] text-orbit-400 hover:text-orbit-300"
        >
          Refresh
        </button>
      </div>

      {healingEvents.length === 0 ? (
        <div className="text-center py-10 px-4 text-xs text-chrome-text-secondary space-y-1">
          <Wrench size={26} className="mx-auto mb-2 text-orbit-400 opacity-80" />
          <p className="font-medium text-chrome-text">No Workflow Failures Recorded</p>
          <p>
            When an autonomous browser action fails (e.g., element not found or layout change), Orbit automatically classifies, diagnoses, and recovers within retry budgets.
          </p>
        </div>
      ) : (
        healingEvents.map((ev) => (
          <div
            key={ev.error_id}
            className="bg-chrome-surface border border-chrome-border rounded-lg p-2.5 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-medium">
                {ev.failure_category}
              </span>
              {ev.recovery_status && (
                <span
                  className={clsx(
                    'text-[10px] px-1.5 py-0.5 rounded capitalize',
                    ev.recovery_status === 'succeeded'
                      ? 'bg-green-500/20 text-green-300'
                      : 'bg-red-500/20 text-red-300'
                  )}
                >
                  {ev.recovery_status} (#{ev.attempt_number})
                </span>
              )}
            </div>
            <p className="text-chrome-text font-medium">{ev.error_message}</p>
            {ev.root_cause && (
              <p className="text-[11px] text-chrome-text-secondary">{ev.root_cause}</p>
            )}
            {ev.outcome_message && (
              <p className="text-[11px] text-orbit-300">{ev.outcome_message}</p>
            )}
          </div>
        ))
      )}
    </div>
  )
}

function ModelsTab() {
  const modelConfigs = useAIStore((s) => s.modelConfigs)
  const modelTestResult = useAIStore((s) => s.modelTestResult)
  const saveModelConfig = useAIStore((s) => s.saveModelConfig)
  const testModelConnection = useAIStore((s) => s.testModelConnection)

  const [provider, setProvider] = useState('openai')
  const [model, setModel] = useState('gpt-4o-mini')
  const [endpoint, setEndpoint] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [temperature, setTemperature] = useState(0.3)
  const [availableModels, setAvailableModels] = useState<string[]>([])
  const [fetchingModels, setFetchingModels] = useState(false)

  const handleFetchModels = async () => {
    setFetchingModels(true)
    try {
      const res = await fetch(`${API_BASE}/models/available`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, model, endpoint, api_key: apiKey })
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && Array.isArray(data.models) && data.models.length > 0) {
        setAvailableModels(data.models)
        setModel(data.models[0])
      }
    } finally {
      setFetchingModels(false)
    }
  }

  const handleProviderChange = (next: string) => {
    setProvider(next)
    if (next === 'openai') {
      setModel('gpt-4o-mini')
      setEndpoint('https://api.openai.com/v1')
    } else if (next === 'gemini') {
      setModel('gemini-2.5-flash')
      setEndpoint('https://generativelanguage.googleapis.com/v1beta')
    } else if (next === 'anthropic') {
      setModel('claude-3-5-sonnet-latest')
      setEndpoint('https://api.anthropic.com/v1')
    } else if (next === 'groq') {
      setModel('llama-3.3-70b-versatile')
      setEndpoint('https://api.groq.com/openai/v1')
    } else if (next === 'ollama') {
      setModel('llama3.2')
      setEndpoint('http://127.0.0.1:11434')
    }
  }

  return (
    <div className="p-3 space-y-4 overflow-y-auto">
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-chrome-text uppercase tracking-wider">
          Configure Default Model
        </h3>

        <div className="space-y-2">
          <label className="block text-xs text-chrome-text-secondary">Provider</label>
          <select
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value)}
            className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
          >
            <option value="openai">OpenAI</option>
            <option value="gemini">Google Gemini</option>
            <option value="anthropic">Anthropic Claude</option>
            <option value="groq">Groq</option>
            <option value="ollama">Ollama (Local)</option>
          </select>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="block text-xs text-chrome-text-secondary">Model Name</label>
            <button
              type="button"
              onClick={handleFetchModels}
              disabled={fetchingModels}
              className="text-[11px] text-orbit-400 hover:text-orbit-300 disabled:opacity-50"
            >
              {fetchingModels ? 'Loading...' : 'Load available models'}
            </button>
          </div>
          {availableModels.length > 0 ? (
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
            >
              {availableModels.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
            />
          )}
        </div>

        <div className="space-y-1">
          <label className="block text-xs text-chrome-text-secondary">API Endpoint</label>
          <input
            type="text"
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            placeholder="Optional custom endpoint"
            className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
          />
        </div>

        {provider !== 'ollama' && (
          <div className="space-y-1">
            <label className="block text-xs text-chrome-text-secondary">API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'groq' ? 'Paste Groq API key (gsk_...)' : 'Paste API key...'}
              className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="block text-xs text-chrome-text-secondary">
            Temperature ({temperature})
          </label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full accent-orbit-500"
          />
        </div>

        <div className="flex gap-2 pt-1">
          <button
            onClick={() => testModelConnection({ provider, model, endpoint, api_key: apiKey })}
            className="px-3 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text"
          >
            Test
          </button>
          <button
            onClick={() =>
              saveModelConfig({
                name: `${provider} (${model})`,
                provider,
                model,
                endpoint,
                api_key: apiKey,
                temperature
              })
            }
            className="px-3 py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium"
          >
            Save as Default
          </button>
        </div>

        {modelTestResult && (
          <p className="text-xs text-orbit-300 bg-chrome-surface border border-chrome-border rounded p-2">
            {modelTestResult}
          </p>
        )}
      </div>

      {/* Saved Configurations */}
      {modelConfigs.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-chrome-border">
          <h4 className="text-xs font-semibold text-chrome-text-secondary uppercase tracking-wider">
            Saved Configurations
          </h4>
          {modelConfigs.map((cfg) => (
            <div
              key={cfg.id}
              className="flex items-center justify-between bg-chrome-surface border border-chrome-border rounded p-2 text-xs"
            >
              <div>
                <p className="font-medium text-chrome-text">{cfg.name}</p>
                <p className="text-[11px] text-chrome-text-secondary">
                  {cfg.provider} · {cfg.model}
                </p>
              </div>
              {cfg.is_default && (
                <span className="px-2 py-0.5 rounded bg-orbit-600/20 text-orbit-300 text-[11px]">
                  Default
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
