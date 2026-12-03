import { create } from 'zustand'
import type { BrowserProfile } from '@shared/types'

interface ProfileState {
  profiles: BrowserProfile[]
  currentProfile: BrowserProfile | null
  loaded: boolean
  load: () => Promise<void>
  createProfile: (data: { name: string; avatar?: string }) => Promise<void>
  switchProfile: (id: string) => Promise<void>
  deleteProfile: (id: string) => Promise<void>
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profiles: [],
  currentProfile: null,
  loaded: false,

  load: async () => {
    try {
      const [profiles, currentProfile] = await Promise.all([
        window.orbit.profiles.getAll(),
        window.orbit.profiles.getCurrent()
      ])
      set({ profiles, currentProfile, loaded: true })
    } catch (err) {
      console.error('Failed to load profiles:', err)
    }
  },

  createProfile: async (data) => {
    try {
      await window.orbit.profiles.create(data)
      await get().load()
    } catch (err) {
      console.error('Failed to create profile:', err)
    }
  },

  switchProfile: async (id) => {
    try {
      await window.orbit.profiles.switchTo(id)
      await get().load()
    } catch (err) {
      console.error('Failed to switch profile:', err)
    }
  },

  deleteProfile: async (id) => {
    try {
      await window.orbit.profiles.delete(id)
      await get().load()
    } catch (err) {
      console.error('Failed to delete profile:', err)
    }
  }
}))
