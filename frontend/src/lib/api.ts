import { isWebFallbackMode } from './webOrbitFallback'

const isDeployedWeb =
  typeof window !== 'undefined' &&
  (isWebFallbackMode() || typeof (window as unknown as { orbit?: unknown }).orbit === 'undefined') &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'

const rawOrigin =
  import.meta.env.VITE_API_URL ||
  (isDeployedWeb ? 'https://clover-37ii.onrender.com' : 'http://127.0.0.1:8000')

export const BACKEND_ORIGIN = rawOrigin.replace(/\/+$/, '')
export const API_BASE = `${BACKEND_ORIGIN}/api/v1`
