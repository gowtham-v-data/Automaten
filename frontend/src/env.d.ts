/// <reference types="vite/client" />

import type { OrbitAPI } from '@shared/types'

declare global {
  interface Window {
    orbit: OrbitAPI
  }
}

export {}
