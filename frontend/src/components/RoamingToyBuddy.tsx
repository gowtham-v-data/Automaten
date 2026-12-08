import { useEffect, useState } from 'react'
import { useAIStore } from '@/stores/aiStore'
import { detectPromptMood } from '@/components/CloverBuddy'

type RoamAction = 'walking' | 'running' | 'waving' | 'holding' | 'sitting' | 'sleeping'
type FacingDir = 'front' | 'back' | 'left' | 'right'

const STATUS_TEXT: Record<RoamAction, string> = {
  walking: 'Exploring Clover...',
  running: 'Sprinting on your AI task!',
  waving: 'Hey! Click me anytime!',
  holding: 'Found a star for you!',
  sitting: 'Taking a quick break...',
  sleeping: 'Cozy nap... Zzz',
}

export default function RoamingToyBuddy() {
  const chatLoading = useAIStore((s) => s.chatLoading)
  const taskLoading = useAIStore((s) => s.taskLoading)
  const chatError = useAIStore((s) => s.chatError)
  const taskError = useAIStore((s) => s.taskError)
  const messages = useAIStore((s) => s.messages)

  const [pos, setPos] = useState({ x: 80, y: 180 })
  const [vel, setVel] = useState({ vx: 1.5, vy: 0.9 })
  const [facing, setFacing] = useState<FacingDir>('right')
  const [action, setAction] = useState<RoamAction>('walking')
  const [hidden, setHidden] = useState(false)

  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || ''
  const aiBusy = chatLoading || taskLoading
  const hasError = Boolean(chatError || taskError)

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

  // Update facing direction whenever velocity changes
  useEffect(() => {
    if (action !== 'walking' && action !== 'running') {
      setFacing('front')
      return
    }
    if (Math.abs(vel.vx) >= Math.abs(vel.vy)) {
      setFacing(vel.vx >= 0 ? 'right' : 'left')
    } else {
      setFacing(vel.vy >= 0 ? 'front' : 'back')
    }
  }, [vel, action])

  // Smooth 2D roaming across the entire browser viewport (left, right, up, down)
  useEffect(() => {
    if (hidden) return
    if (action !== 'walking' && action !== 'running') return

    const mult = action === 'running' ? 2.3 : 1
    const timer = setInterval(() => {
      const minX = 16
      const minY = 96
      const maxX = Math.max(120, window.innerWidth - 76)
      const maxY = Math.max(160, window.innerHeight - 86)

      setPos((prev) => {
        let nx = prev.x + vel.vx * mult
        let ny = prev.y + vel.vy * mult
        let nvx = vel.vx
        let nvy = vel.vy

        if (nx <= minX) {
          nx = minX
          nvx = Math.abs(vel.vx)
        } else if (nx >= maxX) {
          nx = maxX
          nvx = -Math.abs(vel.vx)
        }

        if (ny <= minY) {
          ny = minY
          nvy = Math.abs(vel.vy)
        } else if (ny >= maxY) {
          ny = maxY
          nvy = -Math.abs(vel.vy)
        }

        if (nvx !== vel.vx || nvy !== vel.vy) {
          setVel({ vx: nvx, vy: nvy })
        }
        return { x: nx, y: ny }
      })
    }, 30)

    return () => clearInterval(timer)
  }, [vel, action, hidden])

  // Autonomous direction turns (left, right, up, down) & funny actions
  useEffect(() => {
    if (hidden || aiBusy) return
    const turnTimer = setInterval(() => {
      const dirs = [
        { vx: 1.6, vy: 0.4 },   // right
        { vx: -1.6, vy: 0.4 },  // left
        { vx: 0.3, vy: -1.5 },  // up (back view)
        { vx: 0.3, vy: 1.5 },   // down (front view)
        { vx: 1.2, vy: 1.1 },   // diagonal down-right
        { vx: -1.2, vy: -1.1 }, // diagonal up-left
      ]
      const pick = dirs[Math.floor(Math.random() * dirs.length)]
      setVel(pick)

      setAction((cur) => {
        if (cur === 'walking' && Math.random() < 0.35) {
          const fun: RoamAction[] = ['waving', 'holding', 'running', 'sitting', 'sleeping']
          return fun[Math.floor(Math.random() * fun.length)]
        }
        return 'walking'
      })
    }, 4500)

    return () => clearInterval(turnTimer)
  }, [hidden, aiBusy])

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        className="fixed bottom-3 right-3 z-30 px-2.5 py-1 rounded-full bg-white/90 border border-slate-200 shadow-md text-[11px] text-emerald-700 hover:bg-emerald-50 font-medium"
      >
        Wake Toy Buddy
      </button>
    )
  }

  const handleBuddyClick = () => {
    const order: RoamAction[] = ['waving', 'running', 'holding', 'sleeping', 'sitting', 'walking']
    const next = order[(order.indexOf(action) + 1) % order.length]
    setAction(next)
  }

  const isSide = facing === 'left' || facing === 'right'
  const isBack = facing === 'back'
  const flipX = facing === 'left' ? -1 : 1
  const isMoving = action === 'walking' || action === 'running'

  return (
    <div className="fixed inset-0 pointer-events-none z-30 overflow-hidden select-none">
      {/* 2D Roaming Toy Buddy */}
      <div
        className="absolute pointer-events-auto flex flex-col items-center group"
        style={{
          left: 0,
          top: 0,
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        }}
      >
        {/* Speech bubble on hover or special action */}
        <div
          className={`mb-1 px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 shadow-sm text-[10px] text-slate-700 whitespace-nowrap transition-opacity ${
            action !== 'walking' ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {STATUS_TEXT[action]}
        </div>

        <button
          type="button"
          onClick={handleBuddyClick}
          title="Click Toy Buddy for funny actions!"
          className="cursor-pointer focus:outline-none"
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
              width: 56,
              height: 56,
              transform: `scaleX(${flipX})`,
            }}
          >
            <svg viewBox="0 0 140 150" className="w-full h-full drop-shadow-md">
              <defs>
                <radialGradient id="roam2Head" cx="40%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#b7daf4" />
                  <stop offset="55%" stopColor="#83b4da" />
                  <stop offset="100%" stopColor="#5d8eb6" />
                </radialGradient>
                <linearGradient id="roam2Body" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#9cc7e8" />
                  <stop offset="100%" stopColor="#5f91b8" />
                </linearGradient>
              </defs>

              <ellipse cx="70" cy="141" rx="26" ry="5" fill="#94a3b8" opacity="0.45" />

              {/* Legs */}
              {action === 'sitting' || action === 'sleeping' ? (
                <g>
                  <rect x="44" y="114" width="16" height="22" rx="8" fill="url(#roam2Body)" transform="rotate(-22 52 118)" />
                  <rect x="80" y="114" width="16" height="22" rx="8" fill="url(#roam2Body)" transform="rotate(22 88 118)" />
                </g>
              ) : (
                <>
                  <g className={isMoving ? 'animate-clover-leg-l' : ''}>
                    <rect x={isSide ? 60 : 52} y="112" width="14" height="26" rx="7" fill="url(#roam2Body)" />
                  </g>
                  <g className={isMoving ? 'animate-clover-leg-r' : ''}>
                    <rect x={isSide ? 66 : 74} y="112" width="14" height="26" rx="7" fill="url(#roam2Body)" />
                  </g>
                </>
              )}

              {/* Torso */}
              <rect x={isSide ? 53 : 48} y="80" width={isSide ? 34 : 44} height="40" rx="17" fill="url(#roam2Body)" />

              {/* Backpack visible on Side & Back views */}
              {(isSide || isBack) && (
                <rect
                  x={isBack ? 52 : 42}
                  y="83"
                  width={isBack ? 36 : 16}
                  height="28"
                  rx="8"
                  fill="#4b7ca3"
                />
              )}

              {/* Arms */}
              {!isSide && (
                <path
                  d={action === 'holding' ? 'M49 90 Q46 104 60 103' : 'M49 88 Q34 102 38 115'}
                  stroke="url(#roam2Body)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
              <path
                d={
                  action === 'waving'
                    ? 'M91 88 Q112 68 108 52'
                    : action === 'holding'
                      ? 'M91 90 Q94 104 80 103'
                      : isSide
                        ? 'M72 88 Q82 102 78 114'
                        : 'M91 88 Q106 102 102 115'
                }
                stroke="url(#roam2Body)"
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

              {/* Head (Front / Side / Back) */}
              {isSide ? (
                <path
                  d="M66 10 C84 12 108 50 108 68 C108 82 90 86 70 86 C50 86 42 80 42 66 C42 46 52 10 66 10 Z"
                  fill="url(#roam2Head)"
                />
              ) : (
                <path
                  d="M70 10 C86 10 118 52 118 70 C118 84 96 86 70 86 C44 86 22 84 22 70 C22 52 54 10 70 10 Z"
                  fill="url(#roam2Head)"
                />
              )}

              {/* Face (hidden when walking Up / Back view) */}
              {!isBack && (
                <>
                  {action === 'sleeping' ? (
                    <>
                      <path d="M44 58 Q52 63 60 58" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                      <path d="M80 58 Q88 63 96 58" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                      <text x="106" y="34" fontSize="15" fontWeight="bold" fill="#64748b" className="animate-clover-zzz">
                        Z
                      </text>
                    </>
                  ) : isSide ? (
                    <g className="animate-clover-blink">
                      <ellipse cx="90" cy="55" rx="8" ry="8.5" fill="#ffffff" />
                      <circle cx="92" cy="56" r="4.8" fill="#0f172a" />
                      <circle cx="90" cy="53.5" r="1.8" fill="#ffffff" />
                    </g>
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

                  {!isSide && action !== 'sleeping' && (
                    <path d="M58 70 Q70 76 82 69" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                  )}
                </>
              )}
            </svg>
          </div>
        </button>
      </div>

      {/* Tiny Hide button */}
      <button
        type="button"
        onClick={() => setHidden(true)}
        className="fixed bottom-3 right-3 pointer-events-auto px-2 py-0.5 rounded-full bg-white/80 border border-slate-200 text-[10px] text-slate-400 hover:text-slate-600 shadow-xs"
      >
        Hide Buddy
      </button>
    </div>
  )
}
