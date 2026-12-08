import { useEffect, useRef, useState } from 'react'
import { useAIStore } from '@/stores/aiStore'
import { detectPromptMood } from '@/components/CloverBuddy'

type RoamAction = 'walking' | 'running' | 'waving' | 'holding' | 'sitting' | 'sleeping'

const STATUS_TEXT: Record<RoamAction, string> = {
  walking: 'Strolling across Clover...',
  running: 'Sprinting on your AI task!',
  waving: 'Hey there! Click me anytime!',
  holding: 'Found a star for you!',
  sitting: 'Taking a quick breather...',
  sleeping: 'Cozy nap... Zzz',
}

export default function RoamingToyBuddy() {
  const chatLoading = useAIStore((s) => s.chatLoading)
  const taskLoading = useAIStore((s) => s.taskLoading)
  const chatError = useAIStore((s) => s.chatError)
  const taskError = useAIStore((s) => s.taskError)
  const messages = useAIStore((s) => s.messages)

  const stageRef = useRef<HTMLDivElement>(null)
  const [xPx, setXPx] = useState(24)
  const [dir, setDir] = useState<1 | -1>(1)
  const [action, setAction] = useState<RoamAction>('walking')
  const [minimized, setMinimized] = useState(false)

  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || ''
  const aiBusy = chatLoading || taskLoading
  const hasError = Boolean(chatError || taskError)

  // React to AI state automatically
  useEffect(() => {
    if (aiBusy) {
      setAction('running')
    } else if (hasError) {
      setAction('sitting')
    } else if (lastUserMsg && detectPromptMood(lastUserMsg) === 'excited') {
      setAction('holding')
      const t = setTimeout(() => setAction('walking'), 3500)
      return () => clearTimeout(t)
    }
  }, [aiBusy, hasError, lastUserMsg])

  // Continuous smooth roaming across the full browser width
  useEffect(() => {
    if (minimized) return
    if (action !== 'walking' && action !== 'running') return

    const speed = action === 'running' ? 4.2 : 1.7
    const timer = setInterval(() => {
      const maxW = Math.max(120, (stageRef.current?.clientWidth || 600) - 64)
      setXPx((prev) => {
        const next = prev + speed * dir
        if (next >= maxW) {
          setDir(-1)
          return maxW
        }
        if (next <= 8) {
          setDir(1)
          return 8
        }
        return next
      })
    }, 30)

    return () => clearInterval(timer)
  }, [action, dir, minimized])

  // Periodic funny autonomous behaviors while strolling
  useEffect(() => {
    if (minimized || aiBusy) return
    const cycle = setInterval(() => {
      setAction((cur) => {
        if (cur === 'walking') {
          const picks: RoamAction[] = ['waving', 'holding', 'running', 'sleeping']
          return picks[Math.floor(Math.random() * picks.length)]
        }
        return 'walking'
      })
    }, 6500)
    return () => clearInterval(cycle)
  }, [minimized, aiBusy])

  if (minimized) {
    return (
      <div className="h-6 px-3 flex items-center justify-end bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 shrink-0">
        <button onClick={() => setMinimized(false)} className="hover:text-emerald-600 font-medium">
          Wake Toy Buddy
        </button>
      </div>
    )
  }

  const handleBuddyClick = () => {
    const order: RoamAction[] = ['waving', 'running', 'holding', 'sleeping', 'walking']
    const next = order[(order.indexOf(action) + 1) % order.length]
    setAction(next)
  }

  return (
    <div
      ref={stageRef}
      className="h-11 relative bg-gradient-to-r from-sky-50/70 via-white to-emerald-50/70 border-t border-slate-200 overflow-hidden flex items-center shrink-0 select-none"
    >
      {/* Moving Toy Buddy */}
      <button
        type="button"
        onClick={handleBuddyClick}
        title="Click Toy Buddy to switch actions!"
        className="absolute bottom-0.5 flex items-center gap-2 cursor-pointer focus:outline-none group"
        style={{
          left: 0,
          transform: `translateX(${xPx}px)`,
        }}
      >
        <div
          className={
            action === 'running'
              ? 'animate-clover-run'
              : action === 'walking'
                ? 'animate-clover-walk'
                : ''
          }
          style={{
            width: 38,
            height: 38,
            transform: `scaleX(${action === 'walking' || action === 'running' ? dir : 1})`,
          }}
        >
          <svg viewBox="0 0 140 150" className="w-full h-full drop-shadow-sm">
            <defs>
              <radialGradient id="roamHead" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#b7daf4" />
                <stop offset="55%" stopColor="#83b4da" />
                <stop offset="100%" stopColor="#5d8eb6" />
              </radialGradient>
              <linearGradient id="roamBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#9cc7e8" />
                <stop offset="100%" stopColor="#5f91b8" />
              </linearGradient>
            </defs>

            <ellipse cx="70" cy="141" rx="26" ry="4.5" fill="#cbd5e1" opacity="0.8" />

            {action === 'sitting' || action === 'sleeping' ? (
              <g>
                <rect x="44" y="114" width="16" height="22" rx="8" fill="url(#roamBody)" transform="rotate(-22 52 118)" />
                <rect x="80" y="114" width="16" height="22" rx="8" fill="url(#roamBody)" transform="rotate(22 88 118)" />
              </g>
            ) : (
              <>
                <g className={action === 'walking' || action === 'running' ? 'animate-clover-leg-l' : ''}>
                  <rect x="52" y="112" width="14" height="26" rx="7" fill="url(#roamBody)" />
                </g>
                <g className={action === 'walking' || action === 'running' ? 'animate-clover-leg-r' : ''}>
                  <rect x="74" y="112" width="14" height="26" rx="7" fill="url(#roamBody)" />
                </g>
              </>
            )}

            <rect x="48" y="80" width="44" height="40" rx="18" fill="url(#roamBody)" />

            <path
              d={action === 'holding' ? 'M49 90 Q46 104 60 103' : 'M49 88 Q34 102 38 115'}
              stroke="url(#roamBody)"
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={action === 'waving' ? 'M91 88 Q112 68 108 52' : action === 'holding' ? 'M91 90 Q94 104 80 103' : 'M91 88 Q106 102 102 115'}
              stroke="url(#roamBody)"
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
              className={action === 'waving' ? 'animate-clover-wave' : ''}
            />

            {action === 'holding' && (
              <polygon
                points="70,89 74,98 83,98 76,104 78,113 70,108 62,113 64,104 57,98 66,98"
                fill="#fbbf24"
              />
            )}

            <path
              d="M70 10 C86 10 118 52 118 70 C118 84 96 86 70 86 C44 86 22 84 22 70 C22 52 54 10 70 10 Z"
              fill="url(#roamHead)"
            />

            {action === 'sleeping' ? (
              <>
                <path d="M44 58 Q52 63 60 58" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                <path d="M80 58 Q88 63 96 58" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                <text x="106" y="34" fontSize="15" fontWeight="bold" fill="#64748b" className="animate-clover-zzz">
                  Z
                </text>
              </>
            ) : (
              <g className="animate-clover-blink">
                <ellipse cx="52" cy="56" rx="10" ry="9" fill="#ffffff" />
                <ellipse cx="88" cy="56" rx="10" ry="9" fill="#ffffff" />
                <circle cx="53" cy="57" r="5.5" fill="#0f172a" />
                <circle cx="89" cy="57" r="5.5" fill="#0f172a" />
                <circle cx="51" cy="54.5" r="2" fill="#ffffff" />
                <circle cx="87" cy="54.5" r="2" fill="#ffffff" />
              </g>
            )}

            <path d="M58 70 Q70 76 82 69" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
          </svg>
        </div>

        {/* Speech bubble */}
        <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 shadow-xs text-[11px] text-slate-600 whitespace-nowrap">
          {STATUS_TEXT[action]}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setMinimized(true)}
        className="ml-auto mr-3 z-10 text-[10px] text-slate-400 hover:text-slate-600"
        title="Hide Toy Buddy bar"
      >
        Hide
      </button>
    </div>
  )
}
