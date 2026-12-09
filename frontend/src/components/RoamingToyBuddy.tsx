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
  walking: 'Strolling across Automaten...',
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
            <svg viewBox="0 0 150 155" className="w-full h-full drop-shadow-md">
              <defs>
                <radialGradient id="roamEleHead" cx="42%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#c3d7ea" />
                  <stop offset="60%" stopColor="#9ab5cf" />
                  <stop offset="100%" stopColor="#7795b3" />
                </radialGradient>
                <linearGradient id="roamEleBody" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#b5cce2" />
                  <stop offset="100%" stopColor="#7b99b7" />
                </linearGradient>
                <radialGradient id="roamEleBelly" cx="50%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#d7e5f2" />
                  <stop offset="100%" stopColor="#adc3d9" />
                </radialGradient>
              </defs>

              {/* Floating Bubble Nap */}
              {action === 'bubble_nap' && (
                <circle
                  cx="75"
                  cy="78"
                  r="66"
                  fill="rgba(186, 230, 253, 0.28)"
                  stroke="#38bdf8"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
              )}

              {/* Melting Puddle State */}
              {action === 'melting_puddle' ? (
                <g>
                  <ellipse cx="75" cy="128" rx="54" ry="16" fill="url(#roamEleHead)" />
                  <g className="animate-clover-blink">
                    <ellipse cx="59" cy="124" rx="7.5" ry="7" fill="#ffffff" />
                    <ellipse cx="91" cy="124" rx="7.5" ry="7" fill="#ffffff" />
                    <circle cx="59" cy="125" r="4.2" fill="#0f172a" />
                    <circle cx="91" cy="125" r="4.2" fill="#0f172a" />
                  </g>
                </g>
              ) : action === 'faceplant' ? (
                <g transform="translate(0, 38) rotate(82 75 85)">
                  <ellipse cx="75" cy="132" rx="28" ry="6" fill="#94a3b8" opacity="0.4" />
                  <rect x="52" y="82" width="46" height="40" rx="20" fill="url(#roamEleBody)" />
                  <ellipse cx="36" cy="52" rx="20" ry="22" fill="url(#roamEleHead)" />
                  <ellipse cx="114" cy="52" rx="20" ry="22" fill="url(#roamEleHead)" />
                  <ellipse cx="75" cy="54" rx="34" ry="32" fill="url(#roamEleHead)" />
                  <ellipse cx="91" cy="50" rx="7.5" ry="8" fill="#ffffff" />
                  <circle cx="92" cy="51" r="4.5" fill="#0f172a" />
                </g>
              ) : (
                <>
                  <ellipse cx="75" cy="144" rx="30" ry="5" fill="#94a3b8" opacity="0.45" />

                  {/* Cute Tail */}
                  {!isBack && (
                    <>
                      <path
                        d={isSide ? 'M48 110 Q32 108 30 98' : 'M51 114 Q36 112 34 103'}
                        stroke="#7795b3"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <ellipse
                        cx={isSide ? 29 : 33}
                        cy={isSide ? 97 : 102}
                        rx="3.5"
                        ry="2.5"
                        fill="#5b7896"
                        transform={`rotate(-25 ${isSide ? 29 : 33} ${isSide ? 97 : 102})`}
                      />
                    </>
                  )}

                  {/* Legs */}
                  {action === 'bubble_nap' || action === 'snore_flutter' || action === 'dramatic_sulk' ? (
                    <g>
                      <rect x="46" y="114" width="18" height="24" rx="9" fill="url(#roamEleBody)" stroke="#5b7896" strokeWidth="1.1" transform="rotate(-22 54 122)" />
                      <rect x="86" y="114" width="18" height="24" rx="9" fill="url(#roamEleBody)" stroke="#5b7896" strokeWidth="1.1" transform="rotate(22 96 122)" />
                    </g>
                  ) : (
                    <>
                      <g className={isMoving || action === 'tickle_panic' ? 'animate-clover-leg-l' : ''}>
                        <rect x={isSide ? 64 : 54} y="113" width="16" height="27" rx="8" fill="url(#roamEleBody)" stroke="#5b7896" strokeWidth="1.1" />
                      </g>
                      <g className={isMoving || action === 'tickle_panic' ? 'animate-clover-leg-r' : ''}>
                        <rect x={isSide ? 71 : 80} y="113" width="16" height="27" rx="8" fill="url(#roamEleBody)" stroke="#5b7896" strokeWidth="1.1" />
                      </g>
                    </>
                  )}

                  {/* Giant Snack Round Belly or Chubby Torso */}
                  {action === 'giant_snack' ? (
                    <circle cx="75" cy="100" r="33" fill="url(#roamEleBody)" stroke="#5b7896" strokeWidth="1.2" />
                  ) : (
                    <>
                      <rect
                        x={isSide ? 56 : 52}
                        y="82"
                        width={isSide ? 36 : 46}
                        height="40"
                        rx="19"
                        fill="url(#roamEleBody)"
                        stroke="#5b7896"
                        strokeWidth="1.2"
                      />
                      {!isBack && !isSide && (
                        <ellipse cx="75" cy="105" rx="14" ry="13" fill="url(#roamEleBelly)" />
                      )}
                    </>
                  )}

                  {/* Yellow Backpack */}
                  {(isSide || isBack || action === 'backpack_rummage') && (
                    <g>
                      <rect
                        x={isBack ? 55 : 42}
                        y="83"
                        width={isBack ? 40 : 18}
                        height="30"
                        rx="9"
                        fill="#f5c451"
                        stroke="#c98e23"
                        strokeWidth="1.2"
                      />
                      {isBack && (
                        <>
                          <path d="M56 85 L52 108" stroke="#e5a93b" strokeWidth="4.5" strokeLinecap="round" />
                          <path d="M94 85 L98 108" stroke="#e5a93b" strokeWidth="4.5" strokeLinecap="round" />
                          <polygon
                            points="75,92 77,97 82,97 78,100 79,105 75,102 71,105 72,100 68,97 73,97"
                            fill="#fff4d9"
                          />
                        </>
                      )}
                    </g>
                  )}

                  {/* Yellow Backpack Straps on Front */}
                  {!isBack && !isSide && (
                    <>
                      <path d="M57 84 Q55 96 58 106" stroke="#f5c451" strokeWidth="4" strokeLinecap="round" fill="none" />
                      <path d="M93 84 Q95 96 92 106" stroke="#f5c451" strokeWidth="4" strokeLinecap="round" fill="none" />
                    </>
                  )}

                  {/* Back Tail */}
                  {isBack && (
                    <path d="M75 114 Q79 124 75 129" stroke="#5b7896" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                  )}

                  {/* Arms */}
                  {!isSide && (
                    <path
                      d={
                        action === 'gasp_faint'
                          ? 'M53 90 Q40 68 52 62'
                          : action === 'backpack_rummage'
                            ? 'M53 92 Q50 105 64 104'
                            : action === 'ninja'
                              ? 'M53 90 Q30 78 38 64'
                              : 'M53 90 Q38 104 42 117'
                      }
                      stroke="url(#roamEleBody)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      fill="none"
                    />
                  )}
                  <path
                    d={
                      action === 'moonwalk' || action === 'high_five'
                        ? 'M97 90 Q118 70 114 54'
                        : action === 'gasp_faint'
                          ? 'M97 90 Q110 68 98 62'
                          : action === 'backpack_rummage'
                            ? 'M97 92 Q100 105 86 104'
                            : action === 'ninja'
                              ? 'M97 90 Q122 76 110 62'
                              : isSide
                                ? 'M76 90 Q86 104 82 116'
                                : 'M97 90 Q112 104 108 117'
                    }
                    stroke="url(#roamEleBody)"
                    strokeWidth="12"
                    strokeLinecap="round"
                    fill="none"
                    className={action === 'moonwalk' || action === 'high_five' || action === 'ninja' ? 'animate-clover-wave' : ''}
                  />

                  {/* Props */}
                  {action === 'backpack_rummage' && (
                    <polygon
                      points="75,90 79,99 88,99 81,105 83,114 75,109 67,114 69,105 62,99 71,99"
                      fill="#fbbf24"
                    />
                  )}
                  {action === 'giant_snack' && (
                    <g transform="translate(94, 94)">
                      <circle cx="0" cy="0" r="14" fill="#f59e0b" />
                      <circle cx="0" cy="0" r="5" fill="#ffffff" />
                    </g>
                  )}
                  {action === 'backpack_rummage' && (
                    <g transform="translate(114, 72)">
                      <circle cx="0" cy="0" r="9" fill="#fde047" />
                      <polygon points="8,-2 14,0 8,2" fill="#f97316" />
                    </g>
                  )}
                  {action === 'hide_shell' && (
                    <g transform="translate(75, 90)">
                      <ellipse cx="0" cy="0" rx="22" ry="16" fill="#10b981" />
                      <line x1="0" y1="-16" x2="0" y2="20" stroke="#047857" strokeWidth="2.5" />
                    </g>
                  )}
                  {action === 'confetti_cannon' && (
                    <>
                      <rect x="69" y="6" width="12" height="6" rx="2" fill="#ec4899" />
                      <circle cx="30" cy="24" r="3.5" fill="#fbbf24" />
                      <circle cx="120" cy="28" r="3.5" fill="#10b981" />
                    </>
                  )}

                  {/* Elephant Ears */}
                  {isSide ? (
                    <g>
                      <ellipse cx="52" cy="52" rx="18" ry="24" fill="url(#roamEleHead)" stroke="#5b7896" strokeWidth="1.2" transform="rotate(-10 52 52)" />
                      <ellipse cx="54" cy="53" rx="11" ry="16" fill="#f7c4cf" transform="rotate(-10 54 53)" />
                    </g>
                  ) : (
                    <g>
                      <ellipse cx="32" cy="52" rx="22" ry="25" fill="url(#roamEleHead)" stroke="#5b7896" strokeWidth="1.2" transform="rotate(-14 32 52)" />
                      {!isBack && <ellipse cx="33" cy="53" rx="14" ry="17" fill="#f7c4cf" transform="rotate(-14 33 53)" />}
                      <ellipse cx="118" cy="52" rx="22" ry="25" fill="url(#roamEleHead)" stroke="#5b7896" strokeWidth="1.2" transform="rotate(14 118 52)" />
                      {!isBack && <ellipse cx="117" cy="53" rx="14" ry="17" fill="#f7c4cf" transform="rotate(14 117 53)" />}
                    </g>
                  )}

                  {/* Head */}
                  {isSide ? (
                    <ellipse cx="78" cy="53" rx="29" ry="30" fill="url(#roamEleHead)" stroke="#5b7896" strokeWidth="1.2" />
                  ) : (
                    <ellipse cx="75" cy="54" rx="34" ry="32" fill="url(#roamEleHead)" stroke="#5b7896" strokeWidth="1.2" />
                  )}

                  {/* Ninja Headband */}
                  {action === 'ninja' && <rect x="42" y="34" width="66" height="8" rx="3" fill="#ef4444" />}

                  {/* Face (Front & Side) */}
                  {!isBack && action !== 'dramatic_sulk' && (
                    <>
                      {/* Cheeks */}
                      {!isSide && (
                        <>
                          <ellipse cx="52" cy="62" rx="5.5" ry="3.2" fill="#f497a9" opacity="0.55" />
                          <ellipse cx="98" cy="62" rx="5.5" ry="3.2" fill="#f497a9" opacity="0.55" />
                        </>
                      )}

                      {action === 'bubble_nap' || action === 'snore_flutter' ? (
                        <>
                          <path d="M52 52 Q59 57 66 52" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                          <path d="M84 52 Q91 57 98 52" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                          <text x="112" y="28" fontSize="15" fontWeight="bold" fill="#64748b" className="animate-clover-zzz">
                            Z
                          </text>
                        </>
                      ) : action === 'dizzy_wobble' || action === 'spin_dizzy' ? (
                        <>
                          <text x="51" y="56" fontSize="15" fontWeight="bold" fill="#0f172a">@</text>
                          <text x="85" y="56" fontSize="15" fontWeight="bold" fill="#0f172a">@</text>
                        </>
                      ) : action === 'champion_strut' ? (
                        <g>
                          <rect x="46" y="43" width="24" height="13" rx="4" fill="#0f172a" />
                          <rect x="80" y="43" width="24" height="13" rx="4" fill="#0f172a" />
                          <line x1="70" y1="49" x2="80" y2="49" stroke="#0f172a" strokeWidth="3" />
                        </g>
                      ) : isSide ? (
                        <g className="animate-clover-blink">
                          <ellipse cx="92" cy="49" rx="7" ry="7.5" fill="#ffffff" />
                          <circle cx="94" cy="50" r="4.3" fill="#0f172a" />
                          <circle cx="92.5" cy="47.8" r="1.7" fill="#ffffff" />
                        </g>
                      ) : (
                        <g className="animate-clover-blink">
                          <ellipse cx="59" cy="50" rx="7.5" ry="8" fill="#ffffff" />
                          <ellipse
                            cx="91"
                            cy="50"
                            rx={action === 'magnifying_glass' ? 12 : 7.5}
                            ry={action === 'magnifying_glass' ? 12 : 8}
                            fill="#ffffff"
                          />
                          <circle cx="60" cy="51" r="4.8" fill="#0f172a" />
                          <circle cx="92" cy="51" r={action === 'magnifying_glass' ? 7 : 4.8} fill="#0f172a" />
                          <circle cx="58.5" cy="48.5" r="1.8" fill="#ffffff" />
                          <circle cx="90.5" cy="48.5" r="1.8" fill="#ffffff" />
                        </g>
                      )}

                      {/* Magnifying Glass rim */}
                      {action === 'magnifying_glass' && (
                        <g>
                          <circle cx="91" cy="50" r="16" fill="none" stroke="#475569" strokeWidth="3.5" />
                          <line x1="103" y1="62" x2="116" y2="76" stroke="#475569" strokeWidth="4.5" strokeLinecap="round" />
                        </g>
                      )}

                      {/* Bubblegum bubble */}
                      {action === 'bubblegum' && (
                        <circle cx="76" cy="70" r="15" fill="rgba(244, 114, 182, 0.75)" stroke="#db2777" strokeWidth="2" />
                      )}

                      {/* Tusks */}
                      {isSide ? (
                        <path d="M97 65 Q106 64 109 59 Q104 59 99 61 Z" fill="#fff4d9" stroke="#d4c39c" strokeWidth="0.9" />
                      ) : (
                        <>
                          <path d="M63 66 Q58 72 60 76 Q65 73 67 68 Z" fill="#fff4d9" stroke="#d4c39c" strokeWidth="0.9" />
                          <path d="M87 66 Q92 72 90 76 Q85 73 83 68 Z" fill="#fff4d9" stroke="#d4c39c" strokeWidth="0.9" />
                        </>
                      )}

                      {/* Mouth */}
                      {!isSide && action !== 'bubble_nap' && action !== 'snore_flutter' && action !== 'bubblegum' && (
                        action === 'gasp_faint' ? (
                          <ellipse cx="75" cy="72" rx="5.5" ry="6.5" fill="#1e293b" />
                        ) : (
                          <path d="M66 71 Q75 77 84 71" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                        )
                      )}

                      {/* Elephant Trunk */}
                      <path
                        d={
                          isSide
                            ? 'M102 54 Q116 62 110 76 Q104 82 99 77'
                            : action === 'high_five' || action === 'champion_strut'
                              ? 'M71 58 Q73 72 86 67 Q94 64 90 57'
                              : action === 'bubble_nap' || action === 'snore_flutter'
                                ? 'M71 58 Q68 74 58 74'
                                : 'M71 57 Q71 76 81 79 Q87 79 86 73'
                        }
                        stroke="url(#roamEleHead)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <path
                        d={
                          isSide
                            ? 'M102 54 Q116 62 110 76 Q104 82 99 77'
                            : action === 'high_five' || action === 'champion_strut'
                              ? 'M71 58 Q73 72 86 67 Q94 64 90 57'
                              : action === 'bubble_nap' || action === 'snore_flutter'
                                ? 'M71 58 Q68 74 58 74'
                                : 'M71 57 Q71 76 81 79 Q87 79 86 73'
                        }
                        stroke="#5b7896"
                        strokeWidth="1.1"
                        strokeLinecap="round"
                        fill="none"
                        opacity="0.45"
                      />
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
