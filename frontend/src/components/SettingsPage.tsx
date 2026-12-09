import { useEffect, useState } from 'react'
import { useSettingsStore } from '@/stores/settingsStore'
import { useBookmarkStore } from '@/stores/bookmarkStore'
import type { BrowserSettings, DetectedBrowserSource, ExtensionInfo, SavedPassword, SearchEngine } from '@shared/types'
import clsx from 'clsx'

export default function SettingsPage() {
  const settings = useSettingsStore((s) => s.settings)
  const updateSetting = useSettingsStore((s) => s.updateSetting)

  const [passwords, setPasswords] = useState<SavedPassword[]>([])
  const [pwOrigin, setPwOrigin] = useState('')
  const [pwUser, setPwUser] = useState('')
  const [pwPass, setPwPass] = useState('')

  const [extensions, setExtensions] = useState<ExtensionInfo[]>([])
  const [extError, setExtError] = useState<string | null>(null)

  const [detectedBrowsers, setDetectedBrowsers] = useState<DetectedBrowserSource[]>([])
  const [importMsg, setImportMsg] = useState<string | null>(null)

  const loadExtras = async () => {
    try {
      const [pws, exts, browsers] = await Promise.all([
        window.orbit.passwords.getAll(),
        window.orbit.extensions.list(),
        window.orbit.importer.detectBrowsers(),
      ])
      setPasswords(pws)
      setExtensions(exts)
      setDetectedBrowsers(browsers)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadExtras()
  }, [])

  return (
    <div className="p-4 space-y-6">
      {/* Search Engine */}
      <SettingsSection title="Search Engine" description="Choose your default search engine">
        <select
          value={settings.searchEngine}
          onChange={(e) => updateSetting('searchEngine', e.target.value as SearchEngine)}
          className="h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
        >
          <option value="google">Google</option>
          <option value="bing">Bing</option>
          <option value="duckduckgo">DuckDuckGo</option>
          <option value="yahoo">Yahoo</option>
        </select>
      </SettingsSection>

      {/* Homepage */}
      <SettingsSection title="Homepage" description="URL to load when clicking the home button">
        <input
          type="text"
          value={settings.homepage}
          onChange={(e) => updateSetting('homepage', e.target.value)}
          className="h-8 w-full px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
          placeholder="https://..."
        />
      </SettingsSection>

      {/* New Tab Page */}
      <SettingsSection title="New Tab Page" description="What to show when opening a new tab">
        <div className="space-y-1.5">
          {(['orbit', 'homepage', 'blank'] as const).map((opt) => (
            <label key={opt} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="newTabPage"
                checked={settings.newTabPage === opt}
                onChange={() => updateSetting('newTabPage', opt)}
                className="accent-orbit-500"
              />
              <span className="text-xs text-chrome-text capitalize">
                {opt === 'orbit' ? 'Automaten New Tab' : opt === 'homepage' ? 'Homepage' : 'Blank Page'}
              </span>
            </label>
          ))}
        </div>
      </SettingsSection>

      {/* Theme */}
      <SettingsSection title="Theme" description="Appearance preference">
        <select
          value={settings.theme}
          onChange={(e) => updateSetting('theme', e.target.value as BrowserSettings['theme'])}
          className="h-8 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
        >
          <option value="dark">Dark</option>
          <option value="light">Light</option>
          <option value="system">System</option>
        </select>
      </SettingsSection>

      {/* Show Bookmarks Bar */}
      <SettingsSection title="Bookmarks Bar" description="Show or hide the bookmarks bar">
        <Toggle
          checked={settings.showBookmarksBar}
          onChange={(v) => updateSetting('showBookmarksBar', v)}
        />
      </SettingsSection>

      {/* Restore Session */}
      <SettingsSection title="Restore Session" description="Reopen tabs from last session on startup">
        <Toggle
          checked={settings.restoreSessionOnStartup}
          onChange={(v) => updateSetting('restoreSessionOnStartup', v)}
        />
      </SettingsSection>

      {/* Default Zoom */}
      <SettingsSection title="Default Zoom" description={`Page zoom level: ${settings.defaultZoomLevel}%`}>
        <input
          type="range"
          min={50}
          max={200}
          step={10}
          value={settings.defaultZoomLevel}
          onChange={(e) => updateSetting('defaultZoomLevel', parseInt(e.target.value))}
          className="w-full accent-orbit-500"
        />
        <div className="flex justify-between text-xs text-chrome-text-secondary mt-1">
          <span>50%</span>
          <span>100%</span>
          <span>200%</span>
        </div>
      </SettingsSection>

      {/* Multiple Windows */}
      <SettingsSection title="Windows" description="Open an additional browser window (Ctrl+N)">
        <button
          onClick={() => window.orbit.window.newWindow()}
          className="px-3 py-1.5 rounded bg-orbit-600 hover:bg-orbit-500 text-white text-xs"
        >
          Open New Window
        </button>
      </SettingsSection>

      {/* Saved Passwords */}
      <SettingsSection title="Saved Passwords" description="Encrypted credentials stored locally">
        <div className="space-y-1.5 mb-2">
          <input
            value={pwOrigin}
            onChange={(e) => setPwOrigin(e.target.value)}
            placeholder="Site URL (e.g. https://github.com)"
            className="h-7 w-full px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none"
          />
          <div className="flex gap-1.5">
            <input
              value={pwUser}
              onChange={(e) => setPwUser(e.target.value)}
              placeholder="Username / Email"
              className="h-7 flex-1 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none"
            />
            <input
              type="password"
              value={pwPass}
              onChange={(e) => setPwPass(e.target.value)}
              placeholder="Password"
              className="h-7 flex-1 px-2 bg-chrome-surface border border-chrome-border rounded text-xs text-chrome-text outline-none"
            />
          </div>
          <button
            onClick={async () => {
              if (!pwOrigin.trim() || !pwUser.trim() || !pwPass) return
              await window.orbit.passwords.save(pwOrigin, pwUser, pwPass)
              setPwOrigin('')
              setPwUser('')
              setPwPass('')
              loadExtras()
            }}
            className="px-2.5 py-1 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text"
          >
            + Save Password
          </button>
        </div>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {passwords.map((p) => (
            <div key={p.id} className="flex items-center justify-between p-1.5 rounded bg-chrome-surface text-xs">
              <div className="min-w-0">
                <div className="font-medium truncate">{p.origin}</div>
                <div className="text-[11px] text-chrome-text-secondary truncate">{p.username} • ••••••••</div>
              </div>
              <button
                onClick={async () => {
                  await window.orbit.passwords.delete(p.id)
                  loadExtras()
                }}
                className="text-red-400 hover:underline text-[11px] shrink-0 ml-2"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </SettingsSection>

      {/* Extensions */}
      <SettingsSection title="Extensions" description="Load unpacked Chrome/Electron extensions">
        <button
          onClick={async () => {
            setExtError(null)
            try {
              const res = await window.orbit.extensions.loadUnpacked()
              if (res) loadExtras()
            } catch (err) {
              setExtError(err instanceof Error ? err.message : String(err))
            }
          }}
          className="px-3 py-1.5 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text mb-2"
        >
          Load Unpacked Extension...
        </button>
        {extError && <div className="text-xs text-red-400 mb-1">{extError}</div>}
        <div className="space-y-1">
          {extensions.map((ext) => (
            <div key={ext.id} className="flex items-center justify-between p-1.5 rounded bg-chrome-surface text-xs">
              <div className="min-w-0">
                <div className="font-medium truncate">{ext.name} (v{ext.version})</div>
                <div className="text-[10px] text-chrome-text-secondary truncate">{ext.path}</div>
              </div>
              <button
                onClick={async () => {
                  await window.orbit.extensions.remove(ext.id)
                  loadExtras()
                }}
                className="text-red-400 hover:underline text-[11px] ml-2"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </SettingsSection>

      {/* Import from Other Browsers */}
      <SettingsSection title="Import Browser Data" description="Import bookmarks from Chrome, Edge, Brave, or HTML file">
        <div className="flex flex-wrap gap-1.5">
          {detectedBrowsers.map((b) => (
            <button
              key={b.id}
              onClick={async () => {
                const res = await window.orbit.importer.importBookmarks(b.bookmarksPath, b.name)
                setImportMsg(res.ok ? `Imported ${res.bookmarksImported} bookmarks from ${res.source}.` : res.error || 'Import failed')
                useBookmarkStore.getState().load()
              }}
              className="px-2.5 py-1 rounded bg-orbit-600/80 hover:bg-orbit-500 text-white text-xs"
            >
              Import {b.name}
            </button>
          ))}
          <button
            onClick={async () => {
              const res = await window.orbit.importer.importBookmarks()
              setImportMsg(res.ok ? `Imported ${res.bookmarksImported} bookmarks from ${res.source}.` : res.error || 'Cancelled')
              useBookmarkStore.getState().load()
            }}
            className="px-2.5 py-1 rounded bg-chrome-surface hover:bg-chrome-hover border border-chrome-border text-xs text-chrome-text"
          >
            Choose Bookmarks File...
          </button>
        </div>
        {importMsg && <div className="text-xs text-emerald-400 mt-1.5">{importMsg}</div>}
      </SettingsSection>
    </div>
  )
}

function SettingsSection({
  title,
  description,
  children
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div>
      <h3 className="text-sm font-medium text-chrome-text mb-0.5">{title}</h3>
      <p className="text-xs text-chrome-text-secondary mb-2">{description}</p>
      {children}
    </div>
  )
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative w-9 h-5 rounded-full transition-colors',
        checked ? 'bg-orbit-500' : 'bg-chrome-active'
      )}
    >
      <span
        className={clsx(
          'absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform',
          checked ? 'translate-x-4' : 'translate-x-0.5'
        )}
      />
    </button>
  )
}
