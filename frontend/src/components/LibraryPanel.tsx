import { useEffect, useState } from 'react'
import { FolderOpen, Briefcase, Bot, Wrench, CalendarDays, Sparkles, Plus, Trash2, CheckSquare, Square, Play } from 'lucide-react'
import { useUIStore } from '@/stores/uiStore'

import { API_BASE as API } from '@/lib/api'

type LibTab = 'files' | 'projects' | 'companions' | 'skills' | 'meetings' | 'use-cases'

export default function LibraryPanel() {
  const [tab, setTab] = useState<LibTab>('files')
  const [files, setFiles] = useState<any[]>([])
  const [projects, setProjects] = useState<any[]>([])
  const [companionFiles, setCompanionFiles] = useState<any[]>([])
  const [skills, setSkills] = useState<any[]>([])
  const [meetings, setMeetings] = useState<any[]>([])
  const [useCases, setUseCases] = useState<any[]>([])

  // Quick add inputs
  const [fileName, setFileName] = useState('')
  const [fileContent, setFileContent] = useState('')
  const [projName, setProjName] = useState('')
  const [taskInputs, setTaskInputs] = useState<Record<string, string>>({})
  const [skillName, setSkillName] = useState('')
  const [skillInstr, setSkillInstr] = useState('')
  const [meetTitle, setMeetTitle] = useState('')
  const [meetNotes, setMeetNotes] = useState('')

  const openPanel = useUIStore((s) => s.openPanel)

  const loadAll = async () => {
    try {
      const [f, p, cf, s, m, uc] = await Promise.all([
        fetch(`${API}/library/files`).then((r) => r.json()),
        fetch(`${API}/library/projects`).then((r) => r.json()),
        fetch(`${API}/library/companion-files`).then((r) => r.json()),
        fetch(`${API}/library/skills`).then((r) => r.json()),
        fetch(`${API}/library/meetings`).then((r) => r.json()),
        fetch(`${API}/library/use-cases`).then((r) => r.json()),
      ])
      setFiles(f.files || [])
      setProjects(p.projects || [])
      setCompanionFiles(cf.files || [])
      setSkills(s.skills || [])
      setMeetings(m.meetings || [])
      setUseCases(uc.use_cases || [])
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const pickLocalFile = async () => {
    const picked = await window.orbit.files.pickAndRead()
    if (!picked) return
    await fetch(`${API}/library/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: picked.name, folder: 'Uploads', content_text: picked.content }),
    })
    loadAll()
  }

  const createTextFile = async () => {
    if (!fileName.trim()) return
    await fetch(`${API}/library/files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: fileName.trim(), folder: 'Notes', content_text: fileContent }),
    })
    setFileName('')
    setFileContent('')
    loadAll()
  }

  const createProject = async () => {
    if (!projName.trim()) return
    await fetch(`${API}/library/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: projName.trim() }),
    })
    setProjName('')
    loadAll()
  }

  const addTask = async (projectId: string) => {
    const title = (taskInputs[projectId] || '').trim()
    if (!title) return
    await fetch(`${API}/library/projects/${projectId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    })
    setTaskInputs((prev) => ({ ...prev, [projectId]: '' }))
    loadAll()
  }

  const toggleTask = async (projectId: string, task: any) => {
    const next = task.status === 'done' ? 'todo' : 'done'
    await fetch(`${API}/library/projects/${projectId}/tasks/${task.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    })
    loadAll()
  }

  const createSkill = async () => {
    if (!skillName.trim() || !skillInstr.trim()) return
    await fetch(`${API}/library/skills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: skillName.trim(), instructions: skillInstr.trim() }),
    })
    setSkillName('')
    setSkillInstr('')
    loadAll()
  }

  const createMeeting = async () => {
    if (!meetTitle.trim()) return
    await fetch(`${API}/library/meetings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: meetTitle.trim(),
        meeting_date: new Date().toISOString().slice(0, 10),
        notes: meetNotes,
      }),
    })
    setMeetTitle('')
    setMeetNotes('')
    loadAll()
  }

  const createRoutineFromUseCase = async (uc: any) => {
    await fetch(`${API}/routines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: uc.title,
        description: uc.description,
        schedule_type: uc.recommended_schedule || 'daily',
        schedule_expr: uc.recommended_schedule === 'hourly' ? '00' : '09:00',
        action_prompt: uc.prompt_template,
        enabled: true,
      }),
    })
    openPanel('routines')
  }

  const tabs: { id: LibTab; label: string; icon: any }[] = [
    { id: 'files', label: 'Files', icon: FolderOpen },
    { id: 'projects', label: 'Projects', icon: Briefcase },
    { id: 'companions', label: 'Companions', icon: Bot },
    { id: 'skills', label: 'Skills', icon: Wrench },
    { id: 'meetings', label: 'Meetings', icon: CalendarDays },
    { id: 'use-cases', label: 'Use Cases', icon: Sparkles },
  ]

  return (
    <div className="p-3 space-y-3 text-xs text-chrome-text">
      <div className="flex flex-wrap gap-1 border-b border-chrome-border pb-2">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] ${
                tab === t.id ? 'bg-orbit-600 text-white' : 'bg-chrome-surface hover:bg-chrome-hover text-chrome-text-secondary'
              }`}
            >
              <Icon size={12} />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Files */}
      {tab === 'files' && (
        <div className="space-y-2">
          <div className="flex gap-1.5">
            <button onClick={pickLocalFile} className="px-2.5 py-1.5 rounded bg-orbit-600 hover:bg-orbit-500 text-white">
              + Upload Local File
            </button>
            <button onClick={() => openPanel('routines')} className="px-2.5 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover">
              Manage Routines →
            </button>
          </div>
          <div className="p-2 rounded border border-chrome-border bg-chrome-surface space-y-1.5">
            <input
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="New note filename (e.g. brief.md)"
              className="w-full px-2 py-1 rounded bg-chrome-bg border border-chrome-border outline-none"
            />
            <textarea
              value={fileContent}
              onChange={(e) => setFileContent(e.target.value)}
              rows={2}
              placeholder="Content..."
              className="w-full px-2 py-1 rounded bg-chrome-bg border border-chrome-border outline-none"
            />
            <button onClick={createTextFile} className="px-2 py-1 rounded bg-chrome-hover hover:bg-chrome-active">
              Save Note to Library
            </button>
          </div>
          {files.map((f) => (
            <div key={f.id} className="p-2 rounded border border-chrome-border bg-chrome-surface flex justify-between items-start gap-2">
              <div className="min-w-0">
                <div className="font-medium truncate">{f.name}</div>
                <div className="text-[10px] text-chrome-text-secondary">{f.folder} • {f.size_bytes} bytes</div>
                <div className="text-[11px] text-chrome-text-secondary line-clamp-2 mt-0.5">{f.content_text}</div>
              </div>
              <button
                onClick={async () => {
                  await fetch(`${API}/library/files/${f.id}`, { method: 'DELETE' })
                  loadAll()
                }}
                className="text-red-400 p-1 hover:bg-chrome-hover rounded"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Projects */}
      {tab === 'projects' && (
        <div className="space-y-2">
          <div className="flex gap-1.5">
            <input
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="New project name..."
              className="flex-1 px-2 py-1.5 rounded bg-chrome-bg border border-chrome-border outline-none"
            />
            <button onClick={createProject} className="px-2.5 py-1.5 rounded bg-orbit-600 text-white flex items-center gap-1">
              <Plus size={12} /> Add
            </button>
          </div>
          {projects.map((p) => (
            <div key={p.id} className="p-2.5 rounded border border-chrome-border bg-chrome-surface space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-semibold">{p.name}</span>
                <button
                  onClick={async () => {
                    await fetch(`${API}/library/projects/${p.id}`, { method: 'DELETE' })
                    loadAll()
                  }}
                  className="text-red-400 p-1"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="space-y-1">
                {(p.tasks || []).map((t: any) => (
                  <button
                    key={t.id}
                    onClick={() => toggleTask(p.id, t)}
                    className="w-full flex items-center gap-1.5 text-left hover:bg-chrome-hover p-1 rounded"
                  >
                    {t.status === 'done' ? <CheckSquare size={12} className="text-emerald-400" /> : <Square size={12} />}
                    <span className={t.status === 'done' ? 'line-through text-chrome-text-secondary' : ''}>{t.title}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                <input
                  value={taskInputs[p.id] || ''}
                  onChange={(e) => setTaskInputs((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  placeholder="Add task..."
                  className="flex-1 px-2 py-1 rounded bg-chrome-bg border border-chrome-border text-[11px] outline-none"
                />
                <button onClick={() => addTask(p.id)} className="px-2 py-1 rounded bg-chrome-hover text-[11px]">
                  + Task
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Companion Files */}
      {tab === 'companions' && (
        <div className="space-y-2">
          <div className="text-chrome-text-secondary text-[11px]">
            Files attached to individual AI Companions (manage per companion in AI Companions panel).
          </div>
          {companionFiles.length === 0 && <div className="text-center py-4 text-chrome-text-secondary">No companion files attached yet.</div>}
          {companionFiles.map((cf) => (
            <div key={cf.id} className="p-2 rounded border border-chrome-border bg-chrome-surface">
              <div className="font-medium">{cf.agent_avatar} {cf.agent_name} — {cf.filename}</div>
              <div className="text-[11px] text-chrome-text-secondary line-clamp-2 mt-0.5">{cf.content_text}</div>
            </div>
          ))}
        </div>
      )}

      {/* Skills Library */}
      {tab === 'skills' && (
        <div className="space-y-2">
          <div className="p-2 rounded border border-chrome-border bg-chrome-surface space-y-1.5">
            <input
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="Custom skill name..."
              className="w-full px-2 py-1 rounded bg-chrome-bg border border-chrome-border outline-none"
            />
            <textarea
              value={skillInstr}
              onChange={(e) => setSkillInstr(e.target.value)}
              rows={2}
              placeholder="Skill instructions..."
              className="w-full px-2 py-1 rounded bg-chrome-bg border border-chrome-border outline-none"
            />
            <button onClick={createSkill} className="px-2.5 py-1 rounded bg-orbit-600 text-white">
              + Save Skill
            </button>
          </div>
          {skills.map((s) => (
            <div key={s.id} className="p-2 rounded border border-chrome-border bg-chrome-surface space-y-0.5">
              <div className="flex justify-between">
                <span className="font-medium">{s.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-chrome-bg text-chrome-text-secondary">{s.category}</span>
              </div>
              <div className="text-[11px] text-chrome-text-secondary">{s.description || s.instructions}</div>
            </div>
          ))}
        </div>
      )}

      {/* Meeting Resources */}
      {tab === 'meetings' && (
        <div className="space-y-2">
          <div className="p-2 rounded border border-chrome-border bg-chrome-surface space-y-1.5">
            <input
              value={meetTitle}
              onChange={(e) => setMeetTitle(e.target.value)}
              placeholder="Meeting title..."
              className="w-full px-2 py-1 rounded bg-chrome-bg border border-chrome-border outline-none"
            />
            <textarea
              value={meetNotes}
              onChange={(e) => setMeetNotes(e.target.value)}
              rows={2}
              placeholder="Meeting notes or transcript..."
              className="w-full px-2 py-1 rounded bg-chrome-bg border border-chrome-border outline-none"
            />
            <button onClick={createMeeting} className="px-2.5 py-1 rounded bg-orbit-600 text-white">
              + Save Meeting Resource
            </button>
          </div>
          {meetings.map((m) => (
            <div key={m.id} className="p-2 rounded border border-chrome-border bg-chrome-surface space-y-0.5">
              <div className="flex justify-between">
                <span className="font-medium">{m.title}</span>
                <span className="text-[10px] text-chrome-text-secondary">{m.meeting_date}</span>
              </div>
              <div className="text-[11px] text-chrome-text-secondary whitespace-pre-wrap line-clamp-3">{m.notes}</div>
            </div>
          ))}
        </div>
      )}

      {/* Use Cases */}
      {tab === 'use-cases' && (
        <div className="space-y-2">
          {useCases.map((uc) => (
            <div key={uc.id} className="p-2.5 rounded border border-chrome-border bg-chrome-surface space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {uc.icon} {uc.title}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-chrome-bg text-chrome-text-secondary">{uc.recommended_role}</span>
              </div>
              <div className="text-[11px] text-chrome-text-secondary">{uc.description}</div>
              <button
                onClick={() => createRoutineFromUseCase(uc)}
                className="flex items-center gap-1 px-2 py-1 rounded bg-orbit-600/80 hover:bg-orbit-500 text-white text-[11px]"
              >
                <Play size={11} /> Create Routine ({uc.recommended_schedule})
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
