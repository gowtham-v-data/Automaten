import { useEffect, useRef, useState } from 'react'
import { useAIStore } from '@/stores/aiStore'
import { detectPromptMood } from '@/components/CloverBuddy'

type RoamAction =
  | 'walking'
  | 'running'
  // 1. Idle & Boredom
  | 'faceplant'
  | 'spin_dizzy'
  | 'neck_stretch'
  | 'bubblegum'
  | 'glass_tap'
  | 'ninja'
  // 2. Interactive / Tap & Drag
  | 'tickle_panic'
  | 'boop_rebound'
  | 'slingshot'
  | 'high_five'
  | 'dizzy_wobble'
  // 3. Celebrations
  | 'worm_fail'
  | 'confetti_cannon'
  | 'moonwalk'
  | 'champion_strut'
  | 'popcorn_bounce'
  // 4. Error / Oops
  | 'melting_puddle'
  | 'gasp_faint'
  | 'hide_shell'
  | 'dramatic_sulk'
  // 5. Food & Props
  | 'giant_snack'
  | 'backpack_rummage'
  | 'magnifying_glass'
  // 6. Sleeping
  | 'bubble_nap'
  | 'snore_flutter'

type FacingDir = 'front' | 'back' | 'left' | 'right'

const ACTION_LABELS: Record<RoamAction, string> = {
  walking: 'Strolling across Clover...',
  running: 'Sprinting on your task!',
  faceplant: 'Dramatic faceplant... *peeks*',
  spin_dizzy: 'Wait, where am I?!',
  neck_stretch: 'Periscope mode! Checking the top...',
  bubblegum: '*POP!* Sticky bubblegum!',
  glass_tap: 'Tap tap! Are you still there?',
  ninja: 'Hi-ya! Pretend ninja!',
  tickle_panic: 'Hahaha! Stop tickling!',
  boop_rebound: 'BOOP! *boing*',
  slingshot: 'Wheee! Slingshot launch!',
  high_five: 'High-five! *superhero landing*',
  dizzy_wobble: 'Whoa... seeing stars!',
  worm_fail: 'Upside-down breakdance!',
  confetti_cannon: '*BOOM!* Confetti recoil!',
  moonwalk: 'Smooth moonwalk... *trips*',
  champion_strut: 'Superstar strut!',
  popcorn_bounce: 'Popcorn spin blur!',
  melting_puddle: 'Melted into a puddle...',
  gasp_faint: '*GASP!* Too dramatic!',
  hide_shell: 'Hiding behind a tiny leaf...',
  dramatic_sulk: 'Hmph! *peeks over shoulder*',
  giant_snack: 'Ate a giant donut! *rolls*',
  backpack_rummage: 'Found a rubber duck & a token!',
  magnifying_glass: 'Inspecting your buttons...',
  bubble_nap: 'Floating bubble nap... (tap to pop!)',
  snore_flutter: 'Snoozing... Zzz',
}

const IDLE_ANTICS: RoamAction[] = ['faceplant', 'spin_dizzy', 'neck_stretch', 'bubblegum', 'glass_tap', 'ninja']
const CELEBRATIONS: RoamAction[] = ['worm_fail', 'confetti_cannon', 'moonwalk', 'champion_strut', 'popcorn_bounce']
const ERROR_REACTIONS: RoamAction[] = ['melting_puddle', 'gasp_faint', 'hide_shell', 'dramatic_sulk']
const PROP_COMEDY: RoamAction[] = ['giant_snack', 'backpack_rummage', 'magnifying_glass']
const SLEEP_STATES: RoamAction[] = ['bubble_nap', 'snore_flutter']

export default function RoamingToyBuddy() {
  const chatLoading = useAIStore((s) => s.chatLoading)
  const taskLoading = useAIStore((s) => s.taskLoading)
  const chatError = useAIStore((s) => s.chatError)
  const taskError = useAIStore((s) => s.taskError)
  const messages = useAIStore((s) => s.messages)

  const [pos, setPos] = useState({ x: 90, y: 190 })
  const [vel, setVel] = useState({ vx: 1.6, vy: 0.9 })
  const [facing, setFacing] = useState<FacingDir>('right')
  const [action, setAction] = useState<RoamAction>('walking')
  const [hidden, setHidden] = useState(false)

  // Drag / Slingshot + rapid-tap tracking
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const [dragStretch, setDragStretch] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 })
  const tapTimesRef = useRef<number[]>([])

  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || ''
  const aiBusy = chatLoading || taskLoading
  const hasError = Boolean(chatError || taskError)

  // React to AI state & user prompts
  useEffect(() => {
    if (aiBusy) {
      setAction('running')
    } else if (hasError) {
      setAction(ERROR_REACTIONS[Math.floor(Math.random() * ERROR_REACTIONS.length)])
    } else if (lastUserMsg) {
      const mood = detectPromptMood(lastUserMsg)
      if (mood === 'excited') {
        setAction(CELEBRATIONS[Math.floor(Math.random() * CELEBRATIONS.length)])
      } else if (mood === 'sad') {
        setAction(ERROR_REACTIONS[Math.floor(Math.random() * ERROR_REACTIONS.length)])
      }
    }
  }, [aiBusy, hasError, lastUserMsg])

  // Update facing direction
  useEffect(() => {
    if (action !== 'walking' && action !== 'running' && action !== 'moonwalk' && action !== 'giant_snack') {
      setFacing('front')
      return
    }
    if (Math.abs(vel.vx) >= Math.abs(vel.vy)) {
      setFacing(vel.vx >= 0 ? 'right' : 'left')
    } else {
      setFacing(vel.vy >= 0 ? 'front' : 'back')
    }
  }, [vel, action])

  // Smooth 2D roaming across full browser viewport
  useEffect(() => {
    if (hidden || dragStartRef.current) return
    const movingActions: RoamAction[] = ['walking', 'running', 'moonwalk', 'giant_snack', 'slingshot']
    if (!movingActions.includes(action)) return

    const mult = action === 'running' || action === 'slingshot' ? 2.5 : action === 'moonwalk' ? -1.1 : 1
    const timer = setInterval(() => {
      const minX = 16
      const minY = 96
      const maxX = Math.max(140, window.innerWidth - 104)
      const maxY = Math.max(180, window.innerHeight - 110)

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

  // Autonomous turns & funny idle/prop/sleep antics
  useEffect(() => {
    if (hidden || aiBusy) return
    const timer = setInterval(() => {
      const dirs = [
        { vx: 1.7, vy: 0.4 },
        { vx: -1.7, vy: 0.4 },
        { vx: 0.3, vy: -1.6 },
        { vx: 0.3, vy: 1.6 },
        { vx: 1.2, vy: 1.1 },
        { vx: -1.2, vy: -1.1 },
      ]
      setVel(dirs[Math.floor(Math.random() * dirs.length)])

      setAction((cur) => {
        if (cur === 'walking') {
          const pool = [...IDLE_ANTICS, ...PROP_COMEDY, ...SLEEP_STATES, ...CELEBRATIONS]
          return pool[Math.floor(Math.random() * pool.length)]
        }
        return 'walking'
      })
    }, 5000)

    return () => clearInterval(timer)
  }, [hidden, aiBusy])

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        className="fixed bottom-3 right-3 z-30 px-3 py-1 rounded-full bg-white/95 border border-slate-200 shadow-md text-xs text-emerald-700 hover:bg-emerald-50 font-medium"
      >
        Wake Toy Buddy
      </button>
    )
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current) return
    const dx = Math.max(-55, Math.min(55, e.clientX - dragStartRef.current.x))
    const dy = Math.max(-55, Math.min(55, e.clientY - dragStartRef.current.y))
    setDragStretch({ dx, dy })
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    const start = dragStartRef.current
    dragStartRef.current = null
    setDragStretch({ dx: 0, dy: 0 })

    if (start) {
      const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y)
      if (dist > 22) {
        // Slingshot launch in opposite direction of drag!
        setVel({
          vx: Math.max(-4, Math.min(4, -(e.clientX - start.x) / 14)),
          vy: Math.max(-4, Math.min(4, -(e.clientY - start.y) / 14)),
        })
        setAction('slingshot')
        setTimeout(() => setAction('walking'), 2400)
        return
      }
    }

    // Pop bubble if napping
    if (action === 'bubble_nap') {
      setAction('boop_rebound')
      return
    }

    // Rapid tap detection -> dizzy_wobble
    const now = Date.now()
    tapTimesRef.current = tapTimesRef.current.filter((t) => now - t < 1200)
    tapTimesRef.current.push(now)
    if (tapTimesRef.current.length >= 3) {
      setAction('dizzy_wobble')
      return
    }

    // Tap zone detection (head = boop, belly = tickle, else cycle funny antics)
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const relY = (e.clientY - rect.top) / rect.height
    if (relY < 0.52) {
      setAction('boop_rebound')
    } else if (Math.random() < 0.5) {
      setAction('tickle_panic')
    } else {
      const allFunny: RoamAction[] = [
        'high_five',
        ...IDLE_ANTICS,
        ...CELEBRATIONS,
        ...PROP_COMEDY,
        ...SLEEP_STATES,
        'walking',
      ]
      setAction(allFunny[Math.floor(Math.random() * allFunny.length)])
    }
  }

  const isSide = facing === 'left' || facing === 'right'
  const isBack = facing === 'back'
  const flipX = facing === 'left' ? -1 : 1
  const isMoving = action === 'walking' || action === 'running' || action === 'moonwalk'

  const extraAnimClass =
    action === 'popcorn_bounce' || action === 'spin_dizzy' || action === 'slingshot'
      ? 'animate-clover-spin'
      : action === 'tickle_panic' || action === 'dizzy_wobble'
        ? 'animate-clover-shiver'
        : action === 'boop_rebound'
          ? 'animate-clover-squish'
          : action === 'bubble_nap'
            ? 'animate-clover-float'
            : action === 'running'
              ? 'animate-clover-run'
              : isMoving
                ? 'animate-clover-walk'
                : ''

  return (
    <div className="fixed inset-0 pointer-events-none z-30 overflow-hidden select-none">
      {/* Mid-Size (84px) 2D Roaming Toy Buddy */}
      <div
        className="absolute pointer-events-auto flex flex-col items-center group touch-none"
        style={{
          left: 0,
          top: 0,
          transform: `translate3d(${pos.x + dragStretch.dx * 0.4}px, ${pos.y + dragStretch.dy * 0.4}px, 0)`,
        }}
      >
        <div className="mb-1 px-2.5 py-0.5 rounded-full bg-white/95 border border-slate-200 shadow-sm text-[11px] font-medium text-slate-700 whitespace-nowrap">
          {ACTION_LABELS[action]}
        </div>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          title="Tap head to boop, tap belly to tickle, drag to slingshot!"
          className="cursor-grab active:cursor-grabbing"
        >
          <div
            className={extraAnimClass}
            style={{
              width: 84,
              height: 84,
              transform: `scaleX(${flipX * (1 + Math.abs(dragStretch.dx) * 0.004)}) scaleY(${
                action === 'neck_stretch' ? 1.18 : 1 - Math.abs(dragStretch.dy) * 0.003
              }) ${action === 'worm_fail' ? 'rotate(180deg)' : action === 'gasp_faint' ? 'rotate(-75deg)' : ''}`,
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

              {/* Floating Bubble Nap */}
              {action === 'bubble_nap' && (
                <circle
                  cx="70"
                  cy="76"
                  r="64"
                  fill="rgba(186, 230, 253, 0.28)"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
              )}

              {/* Melting Puddle State */}
              {action === 'melting_puddle' ? (
                <g>
                  <ellipse cx="70" cy="126" rx="52" ry="16" fill="url(#roam2Head)" />
                  <g className="animate-clover-blink">
                    <ellipse cx="55" cy="122" rx="8" ry="7" fill="#ffffff" />
                    <ellipse cx="85" cy="122" rx="8" ry="7" fill="#ffffff" />
                    <circle cx="55" cy="123" r="4.2" fill="#0f172a" />
                    <circle cx="85" cy="123" r="4.2" fill="#0f172a" />
                  </g>
                </g>
              ) : action === 'faceplant' ? (
                <g transform="translate(0, 38) rotate(82 70 85)">
                  <ellipse cx="70" cy="130" rx="28" ry="6" fill="#94a3b8" opacity="0.4" />
                  <rect x="48" y="80" width="44" height="40" rx="18" fill="url(#roam2Body)" />
                  <path
                    d="M70 10 C86 10 118 52 118 70 C118 84 96 86 70 86 C44 86 22 84 22 70 C22 52 54 10 70 10 Z"
                    fill="url(#roam2Head)"
                  />
                  <ellipse cx="88" cy="56" rx="9" ry="8" fill="#ffffff" />
                  <circle cx="89" cy="57" r="4.5" fill="#0f172a" />
                </g>
              ) : (
                <>
                  <ellipse cx="70" cy="141" rx="28" ry="5" fill="#94a3b8" opacity="0.45" />

                  {/* Legs */}
                  {action === 'bubble_nap' || action === 'snore_flutter' || action === 'dramatic_sulk' ? (
                    <g>
                      <rect x="44" y="114" width="16" height="22" rx="8" fill="url(#roam2Body)" transform="rotate(-22 52 118)" />
                      <rect x="80" y="114" width="16" height="22" rx="8" fill="url(#roam2Body)" transform="rotate(22 88 118)" />
                    </g>
                  ) : (
                    <>
                      <g className={isMoving || action === 'tickle_panic' ? 'animate-clover-leg-l' : ''}>
                        <rect x={isSide ? 60 : 52} y="112" width="14" height="26" rx="7" fill="url(#roam2Body)" />
                      </g>
                      <g className={isMoving || action === 'tickle_panic' ? 'animate-clover-leg-r' : ''}>
                        <rect x={isSide ? 66 : 74} y="112" width="14" height="26" rx="7" fill="url(#roam2Body)" />
                      </g>
                    </>
                  )}

                  {/* Giant Snack Round Belly */}
                  {action === 'giant_snack' ? (
                    <circle cx="70" cy="98" r="32" fill="url(#roam2Body)" />
                  ) : (
                    <rect x={isSide ? 53 : 48} y="80" width={isSide ? 34 : 44} height="40" rx="17" fill="url(#roam2Body)" />
                  )}

                  {/* Backpack */}
                  {(isSide || isBack || action === 'backpack_rummage') && (
                    <rect
                      x={isBack ? 52 : 40}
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
                      d={
                        action === 'gasp_faint'
                          ? 'M49 88 Q36 66 48 60'
                          : action === 'backpack_rummage'
                            ? 'M49 90 Q46 104 60 103'
                            : action === 'ninja'
                              ? 'M49 88 Q26 76 34 62'
                              : 'M49 88 Q34 102 38 115'
                      }
                      stroke="url(#roam2Body)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      fill="none"
                    />
                  )}
                  <path
                    d={
                      action === 'moonwalk' || action === 'high_five'
                        ? 'M91 88 Q112 68 108 52'
                        : action === 'gasp_faint'
                          ? 'M91 88 Q104 66 92 60'
                          : action === 'backpack_rummage'
                            ? 'M91 90 Q94 104 80 103'
                            : action === 'ninja'
                              ? 'M91 88 Q116 74 104 60'
                              : isSide
                                ? 'M72 88 Q82 102 78 114'
                                : 'M91 88 Q106 102 102 115'
                    }
                    stroke="url(#roam2Body)"
                    strokeWidth="12"
                    strokeLinecap="round"
                    fill="none"
                    className={action === 'moonwalk' || action === 'high_five' || action === 'ninja' ? 'animate-clover-wave' : ''}
                  />

                  {/* Props */}
                  {action === 'backpack_rummage' && (
                    <polygon
                      points="70,89 74,98 83,98 76,104 78,113 70,108 62,113 64,104 57,98 66,98"
                      fill="#fbbf24"
                    />
                  )}
                  {action === 'giant_snack' && (
                    <g transform="translate(88, 92)">
                      <circle cx="0" cy="0" r="14" fill="#f59e0b" />
                      <circle cx="0" cy="0" r="5" fill="#ffffff" />
                    </g>
                  )}
                  {action === 'backpack_rummage' && (
                    <g transform="translate(106, 70)">
                      <circle cx="0" cy="0" r="9" fill="#fde047" />
                      <polygon points="8,-2 14,0 8,2" fill="#f97316" />
                    </g>
                  )}
                  {action === 'hide_shell' && (
                    <g transform="translate(70, 88)">
                      <ellipse cx="0" cy="0" rx="22" ry="16" fill="#10b981" />
                      <line x1="0" y1="-16" x2="0" y2="20" stroke="#047857" strokeWidth="2.5" />
                    </g>
                  )}
                  {action === 'confetti_cannon' && (
                    <>
                      <rect x="64" y="6" width="12" height="6" rx="2" fill="#ec4899" />
                      <circle cx="28" cy="24" r="3.5" fill="#fbbf24" />
                      <circle cx="112" cy="28" r="3.5" fill="#10b981" />
                    </>
                  )}

                  {/* Head */}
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

                  {/* Ninja Headband */}
                  {action === 'ninja' && <rect x="34" y="34" width="72" height="8" rx="3" fill="#ef4444" />}

                  {/* Face */}
                  {!isBack && action !== 'dramatic_sulk' && (
                    <>
                      {action === 'bubble_nap' || action === 'snore_flutter' ? (
                        <>
                          <path d="M44 58 Q52 63 60 58" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                          <path d="M80 58 Q88 63 96 58" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                          <text x="106" y="34" fontSize="15" fontWeight="bold" fill="#64748b" className="animate-clover-zzz">
                            Z
                          </text>
                        </>
                      ) : action === 'dizzy_wobble' || action === 'spin_dizzy' ? (
                        <>
                          <text x="44" y="61" fontSize="16" fontWeight="bold" fill="#0f172a">@</text>
                          <text x="80" y="61" fontSize="16" fontWeight="bold" fill="#0f172a">@</text>
                        </>
                      ) : action === 'champion_strut' ? (
                        <g>
                          <rect x="38" y="47" width="26" height="14" rx="4" fill="#0f172a" />
                          <rect x="76" y="47" width="26" height="14" rx="4" fill="#0f172a" />
                          <line x1="64" y1="53" x2="76" y2="53" stroke="#0f172a" strokeWidth="3" />
                        </g>
                      ) : isSide ? (
                        <g className="animate-clover-blink">
                          <ellipse cx="90" cy="55" rx="8" ry="8.5" fill="#ffffff" />
                          <circle cx="92" cy="56" r="4.8" fill="#0f172a" />
                          <circle cx="90" cy="53.5" r="1.8" fill="#ffffff" />
                        </g>
                      ) : (
                        <g className="animate-clover-blink">
                          <ellipse cx="52" cy="56" rx="10" ry="9" fill="#ffffff" />
                          <ellipse cx="88" cy="56" rx={action === 'magnifying_glass' ? 14 : 10} ry={action === 'magnifying_glass' ? 13 : 9} fill="#ffffff" />
                          <circle cx="53" cy="57" r="5.5" fill="#0f172a" />
                          <circle cx="89" cy="57" r={action === 'magnifying_glass' ? 8 : 5.5} fill="#0f172a" />
                          <circle cx="51" cy="54.5" r="2" fill="#ffffff" />
                          <circle cx="87" cy="54.5" r="2" fill="#ffffff" />
                        </g>
                      )}

                      {/* Magnifying Glass rim */}
                      {action === 'magnifying_glass' && (
                        <g>
                          <circle cx="88" cy="56" r="17" fill="none" stroke="#475569" strokeWidth="3.5" />
                          <line x1="100" y1="68" x2="114" y2="82" stroke="#475569" strokeWidth="4.5" strokeLinecap="round" />
                        </g>
                      )}

                      {/* Bubblegum bubble */}
                      {action === 'bubblegum' && (
                        <circle cx="72" cy="70" r="16" fill="rgba(244, 114, 182, 0.75)" stroke="#db2777" strokeWidth="2" />
                      )}

                      {/* Mouth */}
                      {!isSide && action !== 'bubble_nap' && action !== 'snore_flutter' && action !== 'bubblegum' && (
                        action === 'gasp_faint' ? (
                          <ellipse cx="70" cy="72" rx="6" ry="7" fill="#1e293b" />
                        ) : (
                          <path d="M58 70 Q70 76 82 69" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
                        )
                      )}
                    </>
                  )}
                </>
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Hide button */}
      <button
        type="button"
        onClick={() => setHidden(true)}
        className="fixed bottom-3 right-3 pointer-events-auto px-2.5 py-1 rounded-full bg-white/90 border border-slate-200 text-[11px] text-slate-500 hover:text-slate-700 shadow-xs"
      >
        Hide Buddy
      </button>
    </div>
  )
}
