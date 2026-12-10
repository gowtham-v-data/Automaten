import { useEffect, useState } from 'react'
import clsx from 'clsx'
import ToyBuddySvg from './ToyBuddySvg'
import { getSelectedToyBuddy, type ToyBuddyAnimal } from './toyBuddyData'

export type BuddyMood = 'idle' | 'happy' | 'thinking' | 'sad' | 'excited'

type ToyAction = 'sitting' | 'sleeping' | 'waking' | 'walking' | 'running' | 'waving' | 'holding' | 'happy' | 'sad'

export function detectPromptMood(text: string): BuddyMood {
  const t = text.toLowerCase()
  if (/(error|fail|bug|broken|sad|sorry|wrong|crash|not working|issue|bad|hate|frustrat)/.test(t)) {
    return 'sad'
  }
  if (/(awesome|great|thanks|thank you|happy|love|nice|good|cool|yay|wow|amazing|perfect|works)/.test(t)) {
    return 'excited'
  }
  if (/(how|what|why|analyze|research|plan|summarize|explain|compare|check|find)/.test(t)) {
    return 'thinking'
  }
  return 'happy'
}

const ACTION_LABELS: Record<ToyAction, string> = {
  sitting: 'Sitting & chilling...',
  sleeping: 'Cozy nap... Zzz',
  waking: 'Yawn! Waking up!',
  walking: 'Taking a stroll across your browser',
  running: 'Sprinting on your task!',
  waving: 'Hello! Need a hand?',
  holding: 'Got a shiny star for you!',
  happy: 'Yay! Everything looks great!',
  sad: 'Aww... let me help fix that',
}

const FUNNY_CYCLE: ToyAction[] = ['waving', 'walking', 'running', 'holding', 'sitting', 'sleeping', 'waking']

export default function CloverBuddy({
  mood = 'idle',
  size = 58,
  label,
}: {
  mood?: BuddyMood
  size?: number
  label?: string
}) {
  const [manualAction, setManualAction] = useState<ToyAction | null>(null)
  const [walkOffset, setWalkOffset] = useState(0)
  const [dir, setDir] = useState<1 | -1>(1)
  const [animal, setAnimal] = useState<ToyBuddyAnimal>(getSelectedToyBuddy)

  useEffect(() => {
    const onBuddyChange = (e: Event) => {
      const next = (e as CustomEvent<ToyBuddyAnimal>).detail
      if (next) setAnimal(next)
    }
    window.addEventListener('automaten:buddy-changed', onBuddyChange)
    return () => window.removeEventListener('automaten:buddy-changed', onBuddyChange)
  }, [])

  const activeAction: ToyAction =
    manualAction ||
    (mood === 'sad'
      ? 'sad'
      : mood === 'thinking'
        ? 'running'
        : mood === 'excited'
          ? 'holding'
          : mood === 'happy'
            ? 'walking'
            : 'sitting')

  // Real-time horizontal walking/running movement (no jumping!)
  useEffect(() => {
    if (activeAction !== 'walking' && activeAction !== 'running') {
      setWalkOffset(0)
      return
    }
    const step = activeAction === 'running' ? 3 : 1.5
    const intervalMs = activeAction === 'running' ? 45 : 70
    const timer = setInterval(() => {
      setWalkOffset((prev) => {
        const next = prev + step * dir
        if (next >= 28) {
          setDir(-1)
          return 28
        }
        if (next <= -4) {
          setDir(1)
          return -4
        }
        return next
      })
    }, intervalMs)
    return () => clearInterval(timer)
  }, [activeAction, dir])

  const handleClick = () => {
    const idx = manualAction ? FUNNY_CYCLE.indexOf(manualAction) : -1
    const next = FUNNY_CYCLE[(idx + 1) % FUNNY_CYCLE.length]
    setManualAction(next)
  }

  const isSitting = activeAction === 'sitting' || activeAction === 'sleeping'
  const isWalking = activeAction === 'walking'
  const isRunning = activeAction === 'running'
  const isWaving = activeAction === 'waving' || activeAction === 'waking'
  const isHolding = activeAction === 'holding'
  const isHappy = activeAction === 'happy'

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Click Toy Buddy for funny real-time actions!"
      className="inline-flex items-center gap-3 select-none text-left group cursor-pointer focus:outline-none w-full"
    >
      <div
        className={clsx(
          'relative flex items-center justify-center shrink-0 transition-transform duration-150',
          isRunning ? 'animate-clover-run' : isWalking ? 'animate-clover-walk' : ''
        )}
        style={{
          width: size,
          height: size,
          transform: `translateX(${walkOffset}px) scaleX(${isWalking || isRunning ? dir : 1})`,
        }}
      >
        <ToyBuddySvg
          animal={animal}
          action={activeAction}
          isSitting={isSitting}
          isMoving={isWalking || isRunning}
          isRunning={isRunning}
          isHappy={isHappy}
          isWaving={isWaving}
          isHolding={isHolding}
          isSad={activeAction === 'sad'}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-chrome-text leading-tight flex items-center gap-1.5">
          <span>Toy Buddy</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#FAF5EC] border border-[#E5DACB] text-[#856038] font-medium capitalize">
            {activeAction}
          </span>
        </div>
        <div className="text-[11px] text-chrome-text-secondary truncate mt-0.5">
          {label || ACTION_LABELS[activeAction]} (click for next action)
        </div>
      </div>
    </button>
  )
}
