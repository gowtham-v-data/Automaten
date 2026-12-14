import { isWebFallbackMode } from './webOrbitFallback'

const isDeployedWeb =
  typeof window !== 'undefined' &&
  (isWebFallbackMode() || typeof (window as unknown as { orbit?: unknown }).orbit === 'undefined') &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'

const desktopBackendUrl =
  typeof window !== 'undefined' &&
  !isWebFallbackMode() &&
  typeof (window as unknown as { orbit?: { ai?: { getBackendUrl?: () => string } } }).orbit?.ai?.getBackendUrl === 'function'
    ? (window as unknown as { orbit: { ai: { getBackendUrl: () => string } } }).orbit.ai.getBackendUrl()
    : null

const rawOrigin =
  import.meta.env.VITE_API_URL ||
  desktopBackendUrl ||
  (isDeployedWeb ? 'https://clover-37ii.onrender.com' : 'http://127.0.0.1:8000')

export const BACKEND_ORIGIN = rawOrigin.replace(/\/+$/, '')
export const API_BASE = `${BACKEND_ORIGIN}/api/v1`
