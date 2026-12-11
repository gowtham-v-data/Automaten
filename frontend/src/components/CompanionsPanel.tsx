import { API_BASE } from '@/lib/api'
import { useEffect, useState, useRef } from 'react'
import {
  Plus, ArrowLeft, Send, Copy, Archive, Trash2, Settings2,
  Brain, MessageSquare, Loader2, AlertTriangle, RotateCcw
} from 'lucide-react'
import clsx from 'clsx'
import { useCompanionStore, type Companion } from '@/stores/companionStore'
import { useAIStore } from '@/stores/aiStore'
import MarkdownContent from '@/components/MarkdownContent'
import CloverBuddy, { detectPromptMood, type BuddyMood } from '@/components/CloverBuddy'

const ALL_TOOLS = [
  { id: 'browser_read', label: 'Read current webpage' },
  { id: 'page_summarize', label: 'Summarize webpages' },
  { id: 'browser_act', label: 'Browser automation' },
  { id: 'memory_read', label: 'Read persistent memory' },
  { id: 'memory_write', label: 'Write persistent memory' }
]

type CompanionView = 'list' | 'chat' | 'edit' | 'memory'

export default function CompanionsPanel() {
  const [view, setView] = useState<CompanionView>('list')
  const [showArchived, setShowArchived] = useState(false)
  const [editingNew, setEditingNew] = useState(false)

  const companions = useCompanionStore((s) => s.companions)
  const selectedId = useCompanionStore((s) => s.selectedCompanionId)
  const loadCompanions = useCompanionStore((s) => s.loadCompanions)
  const selectCompanion = useCompanionStore((s) => s.selectCompanion)
  const duplicateCompanion = useCompanionStore((s) => s.duplicateCompanion)
  const updateCompanion = useCompanionStore((s) => s.updateCompanion)
  const deleteCompanion = useCompanionStore((s) => s.deleteCompanion)
  const loadModelConfigs = useAIStore((s) => s.loadModelConfigs)

  useEffect(() => {
    loadCompanions(showArchived)
    loadModelConfigs()
  }, [showArchived, loadCompanions, loadModelConfigs])

  const selected = companions.find((c) => c.id === selectedId) || null

  const openChat = async (c: Companion) => {
    await selectCompanion(c.id)
    setView('chat')
  }

  const openEdit = async (c: Companion | null) => {
    setEditingNew(c === null)
    if (c) await selectCompanion(c.id)
    setView('edit')
  }

  if (view === 'edit') {
    return (
      <CompanionEditor
        companion={editingNew ? null : selected}
        onBack={() => setView(editingNew ? 'list' : 'chat')}
      />
    )
  }

  if (view === 'memory' && selected) {
    return (
      <CompanionMemoryView
        companion={selected}
        onBack={() => setView('chat')}
      />
    )
  }

  if (view === 'chat' && selected) {
    return (
      <CompanionChatView
        companion={selected}
        onBack={() => setView('list')}
        onEdit={() => setView('edit')}
        onMemory={() => setView('memory')}
      />
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header actions */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-chrome-border">
        <button
          onClick={() => openEdit(null)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium transition-colors"
        >
          <Plus size={13} />
          New Companion
        </button>

        <label className="flex items-center gap-1.5 text-[11px] text-chrome-text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="accent-orbit-500"
          />
          Archived
        </label>
      </div>

      {/* Companions list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {companions.length === 0 ? (
          <div className="text-center py-12 text-xs text-chrome-text-secondary">
            No companions yet. Click &ldquo;New Companion&rdquo; to create one.
          </div>
        ) : (
          companions.map((c) => (
            <div
              key={c.id}
              className={clsx(
                'bg-white border border-slate-200 rounded-xl p-3 space-y-2 shadow-sm hover:shadow-md hover:border-orbit-300 transition-all duration-200',
                c.is_archived && 'opacity-60'
              )}
            >
              <div className="flex items-start gap-2.5">
                <span className="text-xl leading-none shrink-0">{c.avatar}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-chrome-text truncate">{c.name}</p>
                  <p className="text-[11px] text-chrome-text-secondary line-clamp-2 mt-0.5">
                    {c.description || 'No description'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                <button
                  onClick={() => openChat(c)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium shadow-sm transition-all duration-200"
                >
                  <MessageSquare size={12} /> Chat
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(c)}
                    className="p-1.5 rounded hover:bg-chrome-hover text-chrome-text-secondary"
                    title="Configure"
                  >
                    <Settings2 size={12} />
                  </button>
                  <button
                    onClick={() => duplicateCompanion(c.id)}
                    className="p-1.5 rounded hover:bg-chrome-hover text-chrome-text-secondary"
                    title="Duplicate"
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    onClick={() => updateCompanion(c.id, { is_archived: !c.is_archived })}
                    className="p-1.5 rounded hover:bg-chrome-hover text-chrome-text-secondary"
                    title={c.is_archived ? 'Restore' : 'Archive'}
                  >
                    {c.is_archived ? <RotateCcw size={12} /> : <Archive size={12} />}
                  </button>
                  <button
                    onClick={() => deleteCompanion(c.id)}
                    className="p-1.5 rounded hover:bg-chrome-hover text-red-400"
                    title="Delete"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function CompanionChatView({
  companion,
  onBack,
  onEdit,
  onMemory
}: {
  companion: Companion
  onBack: () => void
  onEdit: () => void
  onMemory: () => void
}) {
  const [input, setInput] = useState('')
  const [includePage, setIncludePage] = useState(true)
  const conversations = useCompanionStore((s) => s.conversations)
  const activeConvId = useCompanionStore((s) => s.activeConversationId)
  const messages = useCompanionStore((s) => s.messages)
  const memories = useCompanionStore((s) => s.memories)
  const sending = useCompanionStore((s) => s.sending)
  const error = useCompanionStore((s) => s.error)
  const selectConversation = useCompanionStore((s) => s.selectConversation)
  const sendMessage = useCompanionStore((s) => s.sendMessage)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, sending])

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || sending) return
    const text = input
    setInput('')
    sendMessage(text, includePage)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-chrome-border bg-chrome-surface/40">
        <div className="flex items-center gap-2 min-w-0">
          <button onClick={onBack} className="p-1 rounded hover:bg-chrome-hover" title="Back">
            <ArrowLeft size={14} className="text-chrome-text-secondary" />
          </button>
          <span className="text-base">{companion.avatar}</span>
          <span className="text-xs font-semibold truncate">{companion.name}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={onMemory}
            className="flex items-center gap-1 px-2 py-1 rounded hover:bg-chrome-hover text-xs text-chrome-text-secondary"
            title="Persistent Memory"
          >
            <Brain size={12} className="text-orbit-400" />
            <span>{memories.length}</span>
          </button>
          <button
            onClick={onEdit}
            className="p-1.5 rounded hover:bg-chrome-hover text-chrome-text-secondary"
            title="Configure companion"
          >
            <Settings2 size={13} />
          </button>
        </div>
      </div>

      {/* Conversation selector */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-chrome-border gap-2">
        <select
          value={activeConvId || ''}
          onChange={(e) => selectConversation(companion.id, e.target.value || null)}
          className="flex-1 h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none"
        >
          <option value="">New conversation</option>
          {conversations.map((cv) => (
            <option key={cv.id} value={cv.id}>
              {cv.title}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1 text-[11px] text-chrome-text-secondary shrink-0 cursor-pointer">
          <input
            type="checkbox"
            checked={includePage}
            onChange={(e) => setIncludePage(e.target.checked)}
            className="accent-orbit-500"
          />
          Page
        </label>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center text-center py-8 px-4 text-xs text-chrome-text-secondary space-y-3">
            <CloverBuddy
              mood={sending ? 'thinking' : error ? 'sad' : 'happy'}
              size={64}
              label={`${companion.name} is ready!`}
            />
            <div>
              <p className="font-semibold text-chrome-text mb-1">
                {companion.avatar} {companion.name}
              </p>
              <p>{companion.description}</p>
            </div>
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

        {sending && (
          <div className="flex items-center gap-2 text-xs text-chrome-text-secondary">
            <Loader2 size={13} className="animate-spin text-orbit-400" />
            {companion.name} is thinking...
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs text-red-700 overflow-hidden">
            <AlertTriangle size={14} className="shrink-0 mt-0.5 text-red-500" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 border-t border-chrome-border">
        <div className="flex items-center gap-2 bg-chrome-surface border border-chrome-border focus-within:border-orbit-500 rounded-lg px-2.5 py-1.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${companion.name}...`}
            className="flex-1 bg-transparent text-xs text-chrome-text outline-none placeholder:text-chrome-text-secondary"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="p-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white disabled:opacity-40"
          >
            <Send size={12} />
          </button>
        </div>
      </form>
    </div>
  )
}

function CompanionEditor({
  companion,
  onBack
}: {
  companion: Companion | null
  onBack: () => void
}) {
  const [name, setName] = useState(companion?.name || '')
  const [avatar, setAvatar] = useState(companion?.avatar || '🤖')
  const [description, setDescription] = useState(companion?.description || '')
  const [personality, setPersonality] = useState(companion?.personality || 'helpful and concise')
  const [instructions, setInstructions] = useState(companion?.system_instructions || '')
  const [modelConfigId, setModelConfigId] = useState<string>(companion?.model_config_id || '')
  const [role, setRole] = useState<string>(companion?.role || 'Assistant')
  const [themeColor, setThemeColor] = useState<string>(companion?.theme_color || '#6366f1')
  const [skills, setSkills] = useState<string[]>(companion?.skills || [])
  const [availableSkills, setAvailableSkills] = useState<{ id: string; name: string }[]>([])
  const [cFiles, setCFiles] = useState<{ id: string; filename: string; size_bytes: number }[]>([])
  const [tools, setTools] = useState<string[]>(
    companion?.tools || ['browser_read', 'page_summarize', 'memory_read', 'memory_write']
  )
  const [memoryEnabled, setMemoryEnabled] = useState(companion?.memory_enabled ?? true)

  useEffect(() => {
    fetch(`${API_BASE}/library/skills`)
      .then((r) => r.json())
      .then((d) => setAvailableSkills(d.skills || []))
      .catch(() => {})
    if (companion?.id) {
      fetch(`${API_BASE}/agents/${companion.id}/files`)
        .then((r) => r.json())
        .then((d) => setCFiles(d.files || []))
        .catch(() => {})
    }
  }, [companion?.id])

  const createCompanion = useCompanionStore((s) => s.createCompanion)
  const updateCompanion = useCompanionStore((s) => s.updateCompanion)
  const selectCompanion = useCompanionStore((s) => s.selectCompanion)
  const modelConfigs = useAIStore((s) => s.modelConfigs)

  const toggleTool = (toolId: string) => {
    setTools((prev) =>
      prev.includes(toolId) ? prev.filter((t) => t !== toolId) : [...prev, toolId]
    )
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    const payload = {
      name: name.trim(),
      avatar: avatar.trim() || '🤖',
      description: description.trim(),
      personality: personality.trim(),
      system_instructions: instructions,
      model_config_id: modelConfigId || null,
      role,
      theme_color: themeColor,
      skills,
      tools,
      memory_enabled: memoryEnabled
    }

    if (companion) {
      await updateCompanion(companion.id, payload)
    } else {
      const created = await createCompanion(payload)
      if (created) await selectCompanion(created.id)
    }
    onBack()
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-chrome-border">
        <button type="button" onClick={onBack} className="p-1 rounded hover:bg-chrome-hover">
          <ArrowLeft size={14} className="text-chrome-text-secondary" />
        </button>
        <span className="text-xs font-semibold">
          {companion ? `Edit ${companion.name}` : 'Create Companion'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <div className="flex gap-2">
          <div className="w-16 space-y-1">
            <label className="block text-xs text-chrome-text-secondary">Avatar</label>
            <input
              type="text"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              className="w-full h-8 px-2 text-center bg-chrome-surface border border-chrome-border rounded text-sm outline-none focus:border-orbit-500"
            />
          </div>
          <div className="flex-1 space-y-1">
            <label className="block text-xs text-chrome-text-secondary">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g., Security Auditor"
              className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
            />
          </div>
          <div className="w-14 space-y-1">
            <label className="block text-xs text-chrome-text-secondary">Color</label>
            <input
              type="color"
              value={themeColor}
              onChange={(e) => setThemeColor(e.target.value)}
              className="w-full h-8 p-0.5 bg-chrome-surface border border-chrome-border rounded cursor-pointer"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs text-chrome-text-secondary">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
          >
            <option value="Assistant">Assistant</option>
            <option value="Researcher">Researcher</option>
            <option value="Developer">Developer</option>
            <option value="Recruiter">Recruiter</option>
            <option value="Analyst">Analyst</option>
            <option value="Writer">Writer</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-xs text-chrome-text-secondary">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What this companion specializes in..."
            className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs text-chrome-text-secondary">Personality</label>
          <input
            type="text"
            value={personality}
            onChange={(e) => setPersonality(e.target.value)}
            className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs text-chrome-text-secondary">System Instructions</label>
          <textarea
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Define behavior, tone, output format..."
            className="w-full p-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500 resize-none"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs text-chrome-text-secondary">Model Configuration</label>
          <select
            value={modelConfigId}
            onChange={(e) => setModelConfigId(e.target.value)}
            className="w-full h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
          >
            <option value="">Use Default Model</option>
            {modelConfigs.map((mc) => (
              <option key={mc.id} value={mc.id}>
                {mc.name} ({mc.provider})
              </option>
            ))}
          </select>
        </div>

        {availableSkills.length > 0 && (
          <div className="space-y-1.5">
            <label className="block text-xs text-chrome-text-secondary">Dedicated Skills</label>
            <div className="space-y-1">
              {availableSkills.map((sk) => (
                <label key={sk.id} className="flex items-center gap-2 text-xs text-chrome-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skills.includes(sk.id)}
                    onChange={() =>
                      setSkills((prev) =>
                        prev.includes(sk.id) ? prev.filter((x) => x !== sk.id) : [...prev, sk.id]
                      )
                    }
                    className="accent-orbit-500"
                  />
                  <span>{sk.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {companion?.id && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs text-chrome-text-secondary">Companion Files</label>
              <button
                type="button"
                onClick={async () => {
                  const picked = await window.orbit.files.pickAndRead()
                  if (!picked) return
                  const added = await fetch(`${API_BASE}/agents/${companion.id}/files`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ filename: picked.name, content_text: picked.content }),
                  }).then((r) => r.json())
                  setCFiles((prev) => [added, ...prev])
                }}
                className="text-[11px] text-orbit-400 hover:underline"
              >
                + Attach File
              </button>
            </div>
            <div className="space-y-1">
              {cFiles.map((f) => (
                <div key={f.id} className="flex items-center justify-between px-2 py-1 rounded bg-chrome-surface text-[11px]">
                  <span className="truncate">{f.filename}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`${API_BASE}/agents/${companion.id}/files/${f.id}`, { method: 'DELETE' })
                      setCFiles((prev) => prev.filter((x) => x.id !== f.id))
                    }}
                    className="text-red-400 ml-2"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs text-chrome-text-secondary">Allowed Tools</label>
          <div className="space-y-1">
            {ALL_TOOLS.map((t) => (
              <label key={t.id} className="flex items-center gap-2 text-xs text-chrome-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={tools.includes(t.id)}
                  onChange={() => toggleTool(t.id)}
                  className="accent-orbit-500"
                />
                {t.label}
              </label>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-chrome-text cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={memoryEnabled}
            onChange={(e) => setMemoryEnabled(e.target.checked)}
            className="accent-orbit-500"
          />
          Enable Persistent Memory
        </label>
      </div>

      <div className="p-3 border-t border-chrome-border flex gap-2">
        <button
          type="submit"
          className="flex-1 py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium"
        >
          Save Companion
        </button>
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover text-xs text-chrome-text-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function CompanionMemoryView({
  companion,
  onBack
}: {
  companion: Companion
  onBack: () => void
}) {
  const [memKey, setMemKey] = useState('')
  const [memVal, setMemVal] = useState('')
  const memories = useCompanionStore((s) => s.memories)
  const addMemory = useCompanionStore((s) => s.addMemory)
  const deleteMemory = useCompanionStore((s) => s.deleteMemory)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!memKey.trim() || !memVal.trim()) return
    await addMemory(companion.id, memKey.trim(), memVal.trim())
    setMemKey('')
    setMemVal('')
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-chrome-border">
        <button onClick={onBack} className="p-1 rounded hover:bg-chrome-hover">
          <ArrowLeft size={14} className="text-chrome-text-secondary" />
        </button>
        <Brain size={14} className="text-orbit-400" />
        <span className="text-xs font-semibold truncate">{companion.name} · Memory</span>
      </div>

      <form onSubmit={handleAdd} className="p-3 border-b border-chrome-border space-y-2">
        <input
          type="text"
          value={memKey}
          onChange={(e) => setMemKey(e.target.value)}
          placeholder="Memory key (e.g., preferred_language)"
          className="w-full h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
        />
        <input
          type="text"
          value={memVal}
          onChange={(e) => setMemVal(e.target.value)}
          placeholder="Value (e.g., TypeScript)"
          className="w-full h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
        />
        <button
          type="submit"
          className="w-full py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium"
        >
          Add Memory
        </button>
      </form>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {memories.length === 0 ? (
          <p className="text-center py-8 text-xs text-chrome-text-secondary">
            No persistent memories stored yet.
          </p>
        ) : (
          memories.map((m) => (
            <div
              key={m.id}
              className="flex items-start justify-between gap-2 bg-chrome-surface border border-chrome-border rounded p-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="font-medium text-orbit-300 truncate">{m.memory_key}</p>
                <p className="text-chrome-text break-words mt-0.5">{m.memory_value}</p>
              </div>
              <button
                onClick={() => deleteMemory(companion.id, m.id)}
                className="p-1 rounded hover:bg-chrome-hover text-chrome-text-secondary shrink-0"
                title="Delete memory"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
