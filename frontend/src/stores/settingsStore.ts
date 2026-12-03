import { create } from 'zustand'
import type { BrowserSettings } from '@shared/types'

interface SettingsState {
  settings: BrowserSettings
  loaded: boolean
  load: () => Promise<void>
  updateSetting: <K extends keyof BrowserSettings>(key: K, value: BrowserSettings[K]) => Promise<void>
}

const DEFAULT_SETTINGS: BrowserSettings = {
  searchEngine: 'google',
  homepage: 'about:blank',
  newTabPage: 'orbit',
  theme: 'dark',
  showBookmarksBar: true,
  restoreSessionOnStartup: true,
  defaultZoomLevel: 100
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,

  load: async () => {
    try {
      const settings = await window.orbit.settings.getAll()
      set({ settings, loaded: true })
    } catch (err) {
      console.error('Failed to load settings:', err)
      set({ loaded: true })
    }
  },

  updateSetting: async (key, value) => {
    try {
      await window.orbit.settings.set(key, value)
      set((state) => ({
        settings: { ...state.settings, [key]: value }
      }))
    } catch (err) {
      console.error('Failed to update setting:', err)
    }
  }
}))
