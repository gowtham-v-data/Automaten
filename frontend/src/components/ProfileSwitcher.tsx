import { useEffect, useState } from 'react'
import { User, Plus, ChevronDown } from 'lucide-react'
import { useProfileStore } from '@/stores/profileStore'
import { useUIStore } from '@/stores/uiStore'

export default function ProfileSwitcher() {
  const [isOpen, setIsOpen] = useState(false)
  const setOverlayOpen = useUIStore((s) => s.setOverlayOpen)

  useEffect(() => {
    setOverlayOpen(isOpen)
    return () => setOverlayOpen(false)
  }, [isOpen, setOverlayOpen])
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const currentProfile = useProfileStore((s) => s.currentProfile)
  const profiles = useProfileStore((s) => s.profiles)
  const switchProfile = useProfileStore((s) => s.switchProfile)
  const createProfile = useProfileStore((s) => s.createProfile)

  const handleCreate = () => {
    if (!newName.trim()) return
    createProfile({ name: newName.trim() })
    setNewName('')
    setShowCreate(false)
  }

  return (
    <div className="relative no-drag shrink-0">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 p-1.5 rounded hover:bg-chrome-hover transition-colors"
        title="Switch profile"
      >
        <span className="text-sm">{currentProfile?.avatar || '👤'}</span>
        <ChevronDown size={10} className="text-chrome-text-secondary" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => { setIsOpen(false); setShowCreate(false) }} />
          <div className="absolute right-0 top-full mt-1 z-50 w-56 bg-chrome-surface border border-chrome-border rounded-lg shadow-xl py-1">
            <div className="px-3 py-2 border-b border-chrome-border">
              <p className="text-xs font-medium text-chrome-text">
                {currentProfile?.name || 'Profile'}
              </p>
              <p className="text-xs text-chrome-text-secondary">Current profile</p>
            </div>

            {profiles.map((profile) => (
              <button
                key={profile.id}
                onClick={() => { switchProfile(profile.id); setIsOpen(false) }}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-chrome-hover transition-colors"
              >
                <span className="text-sm">{profile.avatar}</span>
                <span className="text-xs text-chrome-text">{profile.name}</span>
                {profile.id === currentProfile?.id && (
                  <span className="ml-auto text-xs text-orbit-400">✓</span>
                )}
              </button>
            ))}

            <div className="border-t border-chrome-border mt-1 pt-1">
              {showCreate ? (
                <div className="px-3 py-2 space-y-2">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Profile name"
                    className="w-full h-7 px-2 bg-chrome-bg rounded text-xs text-chrome-text outline-none border border-chrome-border focus:border-orbit-500"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleCreate}
                      className="px-2 py-1 bg-orbit-600 text-white text-xs rounded hover:bg-orbit-700"
                    >
                      Create
                    </button>
                    <button
                      onClick={() => setShowCreate(false)}
                      className="px-2 py-1 text-xs text-chrome-text-secondary hover:bg-chrome-hover rounded"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowCreate(true)}
                  className="w-full flex items-center gap-2 px-3 py-2 hover:bg-chrome-hover transition-colors"
                >
                  <Plus size={14} className="text-chrome-text-secondary" />
                  <span className="text-xs text-chrome-text">Add profile</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
