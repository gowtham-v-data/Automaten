const rawOrigin = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export const BACKEND_ORIGIN = rawOrigin.replace(/\/+$/, '')
export const API_BASE = `${BACKEND_ORIGIN}/api/v1`
