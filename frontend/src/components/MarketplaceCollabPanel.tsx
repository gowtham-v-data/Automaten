import { useEffect, useState } from 'react'
import {
  Store, Users, Search, Download, ShieldCheck, Star,
  Plus, UploadCloud, Share2, AlertTriangle, CheckCircle2
} from 'lucide-react'
import clsx from 'clsx'
import { useCompanionStore } from '@/stores/companionStore'

import { API_BASE } from '@/lib/api'

interface MarketplaceAgent {
  id: string
  name: string
  description: string
  avatar: string
  author: string
  category: string
  tools: string[]
  latest_version: string
  security_status: string
  install_count: number
  rating_avg: number
}

interface WorkspaceSummary {
  id: string
  name: string
  description: string
  owner_name: string
}

interface WorkspaceDetail extends WorkspaceSummary {
  members: { id: string; member_email: string; role: string }[]
  shared_resources: { id: string; resource_type: string; resource_name: string; shared_by: string }[]
  activity: { id: string; actor: string; action: string; details: Record<string, unknown>; created_at: number }[]
}

type MainTab = 'marketplace' | 'workspaces'

export default function MarketplaceCollabPanel() {
  const [tab, setTab] = useState<MainTab>('marketplace')
  const [searchQ, setSearchQ] = useState('')
  const [mktAgents, setMktAgents] = useState<MarketplaceAgent[]>([])
  const [showPublish, setShowPublish] = useState(false)
  const [publishAgentId, setPublishAgentId] = useState('')
  const [publishVersion, setPublishVersion] = useState('1.0.0')

  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([])
  const [selectedWsId, setSelectedWsId] = useState('default-ws')
  const [wsDetail, setWsDetail] = useState<WorkspaceDetail | null>(null)
  const [newWsName, setNewWsName] = useState('')
  const [showNewWs, setShowNewWs] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('Member')
  const [shareCompId, setShareCompId] = useState('')

  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const companions = useCompanionStore((s) => s.companions)
  const loadCompanions = useCompanionStore((s) => s.loadCompanions)

  const loadMarketplace = async () => {
    try {
      const res = await fetch(`${API_BASE}/marketplace/agents?q=${encodeURIComponent(searchQ)}`)
      if (res.ok) setMktAgents((await res.json()).agents || [])
    } catch {
      // ignore
    }
  }

  const loadWorkspaces = async (targetId?: string) => {
    try {
      const res = await fetch(`${API_BASE}/workspaces`)
      if (!res.ok) return
      const list: WorkspaceSummary[] = (await res.json()).workspaces || []
      setWorkspaces(list)
      const wsId = targetId || (list.some((w) => w.id === selectedWsId) ? selectedWsId : list[0]?.id)
      if (wsId) {
        setSelectedWsId(wsId)
        const dRes = await fetch(`${API_BASE}/workspaces/${wsId}`)
        if (dRes.ok) setWsDetail(await dRes.json())
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadCompanions()
    loadMarketplace()
    loadWorkspaces()
  }, [])

  useEffect(() => {
    loadMarketplace()
  }, [searchQ])

  const handleInstall = async (agent: MarketplaceAgent) => {
    setError(null)
    setNotice(null)
    try {
      const res = await fetch(`${API_BASE}/marketplace/agents/${agent.id}/install`, { method: 'POST' })
      if (!res.ok) throw new Error('Install failed')
      await Promise.all([loadCompanions(), loadMarketplace()])
      setNotice(`Installed "${agent.name}" (v${agent.latest_version}) to AI Companions.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Install failed')
    }
  }

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!publishAgentId) return
    setError(null)
    setNotice(null)
    try {
      const res = await fetch(`${API_BASE}/marketplace/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          local_agent_id: publishAgentId,
          version: publishVersion
        })
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const msg = data.detail?.issues?.join(' ') || data.detail || 'Publish failed'
        throw new Error(msg)
      }
      setShowPublish(false)
      await loadMarketplace()
      setNotice(`Published companion (v${data.version}, security: ${data.security_status}).`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publish failed')
    }
  }

  const handleCreateWs = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newWsName.trim()) return
    const res = await fetch(`${API_BASE}/workspaces`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newWsName.trim() })
    })
    if (res.ok) {
      const created = await res.json()
      setNewWsName('')
      setShowNewWs(false)
      await loadWorkspaces(created.id)
    }
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim() || !selectedWsId) return
    setError(null)
    const res = await fetch(`${API_BASE}/workspaces/${selectedWsId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_email: inviteEmail.trim(), role: inviteRole })
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      setError(err.detail || 'Invite failed')
      return
    }
    setInviteEmail('')
    await loadWorkspaces(selectedWsId)
  }

  const handleShareCompanion = async () => {
    const comp = companions.find((c) => c.id === shareCompId) || companions[0]
    if (!comp || !selectedWsId) return
    await fetch(`${API_BASE}/workspaces/${selectedWsId}/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resource_type: 'companion',
        resource_id: comp.id,
        resource_name: comp.name
      })
    })
    await loadWorkspaces(selectedWsId)
    setNotice(`Shared "${comp.name}" with workspace.`)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-chrome-border bg-chrome-surface/40">
        {(
          [
            { id: 'marketplace', label: 'Marketplace', icon: Store },
            { id: 'workspaces', label: 'Workspaces', icon: Users }
          ] as const
        ).map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={clsx(
                'flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors',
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
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs text-red-700 overflow-hidden">
            <AlertTriangle size={14} className="shrink-0 mt-0.5 text-red-500" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        )}

        {notice && (
          <div className="flex items-start gap-2 bg-[#EEECFF] border border-[#D4D0FF] rounded-lg p-2.5 text-xs text-[#4338CA]">
            <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {tab === 'marketplace' && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5">
              <div className="flex-1 flex items-center h-8 bg-chrome-surface border border-chrome-border rounded px-2 gap-1.5">
                <Search size={12} className="text-chrome-text-secondary shrink-0" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search marketplace agents..."
                  className="flex-1 bg-transparent text-xs text-chrome-text outline-none"
                />
              </div>
              <button
                onClick={() => {
                  setShowPublish(!showPublish)
                  if (!publishAgentId && companions[0]) setPublishAgentId(companions[0].id)
                }}
                className="flex items-center gap-1 px-2.5 h-8 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs shrink-0"
                title="Publish local companion"
              >
                <UploadCloud size={13} /> Publish
              </button>
            </div>

            {showPublish && (
              <form
                onSubmit={handlePublish}
                className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2 text-xs"
              >
                <p className="font-semibold text-chrome-text">Publish Companion (Security Scanned)</p>
                <select
                  value={publishAgentId}
                  onChange={(e) => setPublishAgentId(e.target.value)}
                  className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text"
                >
                  {companions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.avatar} {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={publishVersion}
                  onChange={(e) => setPublishVersion(e.target.value)}
                  placeholder="Version (e.g., 1.0.0)"
                  className="w-full h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text"
                />
                <button
                  type="submit"
                  className="w-full py-1.5 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs font-medium"
                >
                  Validate &amp; Publish
                </button>
              </form>
            )}

            {mktAgents.map((agent) => (
              <div
                key={agent.id}
                className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2 text-xs"
              >
                <div className="flex items-start gap-2.5">
                  <span className="text-xl leading-none shrink-0">{agent.avatar}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-chrome-text truncate">{agent.name}</p>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EEECFF] text-[#4338CA] border border-[#D4D0FF] font-medium flex items-center gap-0.5 shrink-0">
                        <ShieldCheck size={10} /> {agent.security_status}
                      </span>
                    </div>
                    <p className="text-[11px] text-chrome-text-secondary mt-0.5">
                      {agent.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-chrome-border/60 text-[11px] text-chrome-text-secondary">
                  <span className="flex items-center gap-2">
                    <span>v{agent.latest_version}</span>
                    <span className="flex items-center gap-0.5 text-amber-600 font-medium">
                      <Star size={11} className="fill-amber-400 text-amber-500" /> {agent.rating_avg}
                    </span>
                    <span>{agent.install_count} installs</span>
                  </span>

                  <button
                    onClick={() => handleInstall(agent)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EEECFF] hover:bg-[#E0DCFF] text-[#4338CA] border border-[#D4D0FF] font-medium transition-colors"
                  >
                    <Download size={11} /> Install
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'workspaces' && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-1.5">
              <select
                value={selectedWsId}
                onChange={(e) => loadWorkspaces(e.target.value)}
                className="flex-1 h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text"
              >
                {workspaces.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowNewWs(!showNewWs)}
                className="p-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border"
                title="Create Workspace"
              >
                <Plus size={14} />
              </button>
            </div>

            {showNewWs && (
              <form onSubmit={handleCreateWs} className="flex gap-1.5">
                <input
                  type="text"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="Workspace name..."
                  className="flex-1 h-7 px-2 bg-chrome-surface border border-chrome-border rounded text-xs"
                  autoFocus
                />
                <button type="submit" className="px-2.5 py-1 rounded bg-orbit-600 text-white">
                  Create
                </button>
              </form>
            )}

            {wsDetail && (
              <>
                {/* Members & Invite */}
                <div className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2">
                  <p className="font-semibold text-chrome-text">Members ({wsDetail.members.length})</p>
                  <div className="space-y-1">
                    {wsDetail.members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-[11px]">
                        <span className="text-chrome-text truncate">{m.member_email}</span>
                        <span className="px-1.5 py-0.5 rounded bg-chrome-bg text-orbit-300">{m.role}</span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleInvite} className="flex gap-1.5 pt-1">
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="teammate@company.com"
                      className="flex-1 h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-[11px]"
                    />
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      className="h-7 px-1.5 bg-chrome-bg border border-chrome-border rounded text-[11px]"
                    >
                      <option value="Administrator">Admin</option>
                      <option value="Member">Member</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                    <button type="submit" className="px-2 rounded bg-orbit-600 text-white text-[11px]">
                      Invite
                    </button>
                  </form>
                </div>

                {/* Share Companion */}
                <div className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-2">
                  <p className="font-semibold text-chrome-text">
                    Shared Resources ({wsDetail.shared_resources.length})
                  </p>
                  <div className="flex gap-1.5">
                    <select
                      value={shareCompId || companions[0]?.id || ''}
                      onChange={(e) => setShareCompId(e.target.value)}
                      className="flex-1 h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-[11px]"
                    >
                      {companions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.avatar} {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleShareCompanion}
                      className="flex items-center gap-1 px-2.5 rounded-md bg-[#EEECFF] hover:bg-[#E0DCFF] text-[#4338CA] border border-[#D4D0FF] font-medium text-[11px] transition-colors"
                    >
                      <Share2 size={11} /> Share
                    </button>
                  </div>
                  {wsDetail.shared_resources.map((sr) => (
                    <div key={sr.id} className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-chrome-text">{sr.resource_name}</span>
                      <span className="text-chrome-text-secondary">{sr.resource_type}</span>
                    </div>
                  ))}
                </div>

                {/* Activity */}
                <div className="bg-chrome-surface border border-chrome-border rounded-lg p-3 space-y-1.5">
                  <p className="font-semibold text-chrome-text">Recent Activity</p>
                  {wsDetail.activity.length === 0 ? (
                    <p className="text-[11px] text-chrome-text-secondary">No activity yet.</p>
                  ) : (
                    wsDetail.activity.slice(0, 8).map((a) => (
                      <div key={a.id} className="text-[11px] text-chrome-text-secondary">
                        <span className="text-orbit-300">{a.actor}</span> · {a.action}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
