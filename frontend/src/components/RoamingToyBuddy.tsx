import { useEffect, useRef, useState } from 'react'
import { useAIStore } from '@/stores/aiStore'
import { detectPromptMood } from '@/components/CloverBuddy'
import ToyBuddySvg from './ToyBuddySvg'
import {
  TOY_BUDDY_CATALOG,
  getSelectedToyBuddy,
  setSelectedToyBuddy,
  type ToyBuddyAnimal,
} from './toyBuddyData'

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
  const [animal, setAnimal] = useState<ToyBuddyAnimal>(getSelectedToyBuddy)
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    const onBuddyChange = (e: Event) => {
      const next = (e as CustomEvent<ToyBuddyAnimal>).detail
      if (next) setAnimal(next)
    }
    window.addEventListener('automaten:buddy-changed', onBuddyChange)
    return () => window.removeEventListener('automaten:buddy-changed', onBuddyChange)
  }, [])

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
        className="fixed bottom-3 right-3 z-30 px-3 py-1 rounded-full bg-white/95 border border-slate-200 shadow-md text-xs text-orbit-700 hover:bg-orbit-100 font-medium"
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
          : action === 'bubble_nap' || action === 'bubblegum'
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
            <ToyBuddySvg
              animal={animal}
              action={action}
              isSide={isSide}
              isBack={isBack}
              isMoving={isMoving}
              isRunning={action === 'running'}
            />
          </div>
        </div>
      </div>

      {/* 10-Animal Toy Buddy Picker + Hide Control */}
      <div className="fixed bottom-3 right-3 pointer-events-auto flex flex-col items-end gap-2">
        {pickerOpen && (
          <div className="w-72 rounded-2xl bg-white border border-[#E5DACB] shadow-xl p-3 space-y-2">
            <div className="flex items-center justify-between border-b border-[#E5DACB] pb-2">
              <span className="text-xs font-semibold text-[#1F1A14]">
                Choose Your Toy Buddy (10)
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="text-[11px] text-[#6B5E50] hover:text-[#1F1A14]"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
              {TOY_BUDDY_CATALOG.map((b) => {
                const selected = animal === b.id
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedToyBuddy(b.id)
                      setAnimal(b.id)
                      setAction(b.signatureAction)
                      setPickerOpen(false)
                    }}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#FAF5EC] border-[#9C7448] shadow-xs'
                        : 'bg-white border-[#E5DACB] hover:bg-[#FAF5EC]/70'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-black/10"
                      style={{ backgroundColor: b.swatch }}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#1F1A14] truncate">{b.name}</div>
                      <div className="text-[9px] text-[#6B5E50] truncate">{b.signatureTitle}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            className="px-3 py-1 rounded-full bg-[#FAF5EC] hover:bg-[#F2EAE0] border border-[#E5DACB] text-[11px] font-medium text-[#856038] shadow-xs transition-colors cursor-pointer"
          >
            {TOY_BUDDY_CATALOG.find((b) => b.id === animal)?.name || 'Toy Buddy'} ▾
          </button>
          <button
            type="button"
            onClick={() => {
              const info = TOY_BUDDY_CATALOG.find((b) => b.id === animal)
              if (info) setAction(info.signatureAction)
            }}
            className="px-2.5 py-1 rounded-full bg-[#9C7448] hover:bg-[#856038] text-[11px] font-medium text-white shadow-xs transition-colors cursor-pointer"
          >
            Funny Action
          </button>
          <button
            type="button"
            onClick={() => setHidden(true)}
            className="px-2.5 py-1 rounded-full bg-white/95 border border-[#E5DACB] text-[11px] text-[#6B5E50] hover:text-[#1F1A14] shadow-xs cursor-pointer"
          >
            Hide
          </button>
        </div>
      </div>
    </div>
  )
}
