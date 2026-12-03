import { create } from 'zustand'
import type { DownloadItem } from '@shared/types'

interface DownloadState {
  downloads: DownloadItem[]
  initialized: boolean
  init: () => void
  pause: (id: string) => Promise<void>
  resume: (id: string) => Promise<void>
  cancel: (id: string) => Promise<void>
  openFile: (id: string) => Promise<void>
  showInFolder: (id: string) => Promise<void>
  clear: () => Promise<void>
}

export const useDownloadStore = create<DownloadState>((set, get) => ({
  downloads: [],
  initialized: false,

  init: () => {
    if (get().initialized) return
    set({ initialized: true })

    // Load existing downloads
    window.orbit.downloads.getAll().then((downloads) => {
      set({ downloads })
    }).catch(console.error)

    // Listen for download events
    window.orbit.downloads.onStarted((download) => {
      set((state) => ({ downloads: [download, ...state.downloads] }))
    })

    window.orbit.downloads.onProgress((download) => {
      set((state) => ({
        downloads: state.downloads.map((d) => (d.id === download.id ? download : d))
      }))
    })

    window.orbit.downloads.onCompleted((download) => {
      set((state) => ({
        downloads: state.downloads.map((d) => (d.id === download.id ? download : d))
      }))
    })
  },

  pause: async (id) => {
    try { await window.orbit.downloads.pause(id) } catch (err) { console.error(err) }
  },
  resume: async (id) => {
    try { await window.orbit.downloads.resume(id) } catch (err) { console.error(err) }
  },
  cancel: async (id) => {
    try { await window.orbit.downloads.cancel(id) } catch (err) { console.error(err) }
  },
  openFile: async (id) => {
    try { await window.orbit.downloads.openFile(id) } catch (err) { console.error(err) }
  },
  showInFolder: async (id) => {
    try { await window.orbit.downloads.showInFolder(id) } catch (err) { console.error(err) }
  },
  clear: async () => {
    try {
      await window.orbit.downloads.clear()
      set((state) => ({ downloads: state.downloads.filter((d) => d.state === 'progressing') }))
    } catch (err) {
      console.error(err)
    }
  }
}))
