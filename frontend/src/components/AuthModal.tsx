import { useEffect, useRef, useState } from 'react'
import { X, Mail, Lock, User, Loader2 } from 'lucide-react'
import { API_BASE } from '@/lib/api'
import { isWebFallbackMode } from '@/lib/webOrbitFallback'
import CloverLogo from './landing/CloverLogo'

export interface AuthUser {
  id: string
  email: string
  name: string
  provider: string
  avatar_url?: string
}

interface AuthModalProps {
  open: boolean
  onClose: () => void
  onAuthenticated: (user: AuthUser, token: string) => void
  variant?: 'default' | 'sandal'
}

const DEFAULT_GOOGLE_CLIENT_ID =
  '645488293921-0biqtq3eib5ov27lo8s1o2lbb1299nbi.apps.googleusercontent.com'

function getGoogleClientId(): string {
  return (
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    (isWebFallbackMode() ? DEFAULT_GOOGLE_CLIENT_ID : '')
  )
}

export default function AuthModal({ open, onClose, onAuthenticated, variant = 'default' }: AuthModalProps) {
  const isSandal = variant === 'sandal'
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const googleBtnRef = useRef<HTMLDivElement>(null)
  const onAuthRef = useRef(onAuthenticated)
  const onCloseRef = useRef(onClose)
  onAuthRef.current = onAuthenticated
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const isDesktopApp = !isWebFallbackMode()
  const googleClientId = getGoogleClientId()

  useEffect(() => {
    if (!open || !googleClientId || isDesktopApp) return

    let cancelled = false
    const renderGoogleButton = () => {
      if (cancelled || !googleBtnRef.current) return false
      const g = (window as unknown as { google?: any }).google
      if (!g?.accounts?.id) return false
      try {
        g.accounts.id.initialize({
          client_id: googleClientId,
          ux_mode: 'popup',
          callback: async (response: { credential?: string }) => {
            if (!response.credential) return
            setLoading(true)
            setError(null)
            try {
              const res = await fetch(`${API_BASE}/auth/google`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: response.credential }),
              })
              const data = await res.json()
              if (!res.ok) throw new Error(data.detail || 'Google sign-in failed')
              onAuthRef.current(data.user, data.token)
              onCloseRef.current()
            } catch (err) {
              setError(err instanceof Error ? err.message : String(err))
            } finally {
              setLoading(false)
            }
          },
        })
        googleBtnRef.current.innerHTML = ''
        g.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'outline',
          size: 'large',
          width: 320,
          text: mode === 'signup' ? 'signup_with' : 'continue_with',
        })
        return true
      } catch {
        return false
      }
    }

    if (!renderGoogleButton()) {
      const timer = setInterval(() => {
        if (renderGoogleButton()) clearInterval(timer)
      }, 300)
      return () => {
        cancelled = true
        clearInterval(timer)
      }
    }
    return () => {
      cancelled = true
    }
  }, [open, mode, googleClientId, isDesktopApp])

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 10000)
    try {
      const endpoint = mode === 'signup' ? '/auth/signup' : '/auth/login'
      const body = mode === 'signup' ? { name, email, password } : { email, password }
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Authentication failed')
      onAuthenticated(data.user, data.token)
      onClose()
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Backend request timed out. Make sure the AI backend is running.')
      } else {
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      clearTimeout(timer)
      setLoading(false)
    }
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-300 ${
        isSandal ? 'bg-[#1F1A14]/45 backdrop-blur-sm' : 'bg-black/40'
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full max-w-sm rounded-2xl p-6 space-y-4 transition-all duration-300 ${
          isSandal
            ? 'bg-white border border-[#E8DDD0] shadow-[0_24px_60px_-15px_rgba(120,90,56,0.28)] text-[#1F1A14]'
            : 'bg-white border border-[#E4E4EA] shadow-2xl text-[#111827]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {isSandal ? (
              <CloverLogo size={24} />
            ) : (
              <div className="w-6 h-6 rounded-lg bg-[#635BFF] text-white text-xs font-bold flex items-center justify-center shrink-0">
                A
              </div>
            )}
            <h2 className="text-base font-semibold">
              {mode === 'login' ? 'Sign in to Automaten' : 'Create Automaten Account'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isSandal ? 'hover:bg-[#FAF5EC] text-[#5E5448]' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div
              className={`flex items-center gap-2 px-3 h-10 rounded-xl border transition-colors ${
                isSandal
                  ? 'border-[#E3D4BF] bg-[#FAF5EC] focus-within:border-[#9C7448]'
                  : 'border-[#E4E4EA] bg-[#F4F4F6] focus-within:border-[#635BFF]'
              }`}
            >
              <User size={15} className={isSandal ? 'text-[#85796B]' : 'text-slate-400'} />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                required
                className="flex-1 bg-transparent text-sm outline-none placeholder-[#85796B]"
              />
            </div>
          )}

          <div
            className={`flex items-center gap-2 px-3 h-10 rounded-xl border transition-colors ${
              isSandal
                ? 'border-[#E3D4BF] bg-[#FAF5EC] focus-within:border-[#9C7448]'
                : 'border-slate-200 bg-slate-50 focus-within:border-orbit-500'
            }`}
          >
            <Mail size={15} className={isSandal ? 'text-[#85796B]' : 'text-slate-400'} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              required
              className="flex-1 bg-transparent text-sm outline-none placeholder-[#85796B]"
            />
          </div>

          <div
            className={`flex items-center gap-2 px-3 h-10 rounded-xl border transition-colors ${
              isSandal
                ? 'border-[#E3D4BF] bg-[#FAF5EC] focus-within:border-[#9C7448]'
                : 'border-slate-200 bg-slate-50 focus-within:border-orbit-500'
            }`}
          >
            <Lock size={15} className={isSandal ? 'text-[#85796B]' : 'text-slate-400'} />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              required
              minLength={6}
              className="flex-1 bg-transparent text-sm outline-none placeholder-[#85796B]"
            />
          </div>

          {error && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full h-10 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-all duration-300 cursor-pointer ${
                isSandal
                  ? 'bg-[#9C7448] hover:bg-[#856038] shadow-sm shadow-[#9C7448]/25'
                  : 'bg-[#635BFF] hover:bg-[#5249F5] shadow-sm shadow-[#635BFF]/25'
            }`}
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className={`flex-grow border-t ${isSandal ? 'border-[#E8DDD0]' : 'border-slate-200'}`} />
          <span className={`px-2 text-[11px] uppercase ${isSandal ? 'text-[#85796B]' : 'text-slate-400'}`}>
            or
          </span>
          <div className={`flex-grow border-t ${isSandal ? 'border-[#E8DDD0]' : 'border-slate-200'}`} />
        </div>

        {googleClientId && !isDesktopApp ? (
          <div ref={googleBtnRef} className="flex justify-center" />
        ) : (
          <button
            type="button"
            disabled={loading}
            onClick={async () => {
              if (isDesktopApp) {
                setLoading(true)
                setError(null)
                try {
                  const res = await window.orbit.auth.googleLogin()
                  if (res.ok && res.user && res.token) {
                    onAuthRef.current(res.user, res.token)
                    onCloseRef.current()
                  } else if (res.error && res.error !== 'Sign-in window closed.') {
                    setError(res.error)
                  }
                } catch (err) {
                  setError(err instanceof Error ? err.message : String(err))
                } finally {
                  setLoading(false)
                }
                return
              }
              setError('Set VITE_GOOGLE_CLIENT_ID in environment variables to enable 1-click Google Sign-In.')
            }}
            className={`w-full h-10 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer ${
              isSandal
                ? 'border-[#E3D4BF] bg-[#FAF5EC] hover:bg-[#F2E7D8] text-[#1F1A14]'
                : 'border-[#E4E4EA] bg-[#F4F4F6] hover:bg-[#ECECF1] text-[#111827]'
            }`}
          >
            <span className={`font-bold ${isSandal ? 'text-[#9C7448]' : 'text-[#635BFF]'}`}>G</span> Continue with Google
          </button>
        )}

        <div className={`text-center text-xs ${isSandal ? 'text-[#5E5448]' : 'text-slate-500'}`}>
          {mode === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`font-semibold hover:underline cursor-pointer ${
                isSandal ? 'text-[#9C7448]' : 'text-[#635BFF]'
                }`}
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`font-semibold hover:underline cursor-pointer ${
                isSandal ? 'text-[#9C7448]' : 'text-[#635BFF]'
                }`}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
