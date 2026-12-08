import { useEffect, useState } from 'react'
import clsx from 'clsx'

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
        <svg viewBox="0 0 140 150" className="w-full h-full drop-shadow-sm">
          <defs>
            <radialGradient id="toyHeadGrad" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#b7daf4" />
              <stop offset="55%" stopColor="#83b4da" />
              <stop offset="100%" stopColor="#5d8eb6" />
            </radialGradient>
            <linearGradient id="toyBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9cc7e8" />
              <stop offset="100%" stopColor="#5f91b8" />
            </linearGradient>
            <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </radialGradient>
          </defs>

          {/* Soft floor shadow */}
          <ellipse cx="70" cy="140" rx={isSitting ? 32 : 26} ry="5" fill="#cbd5e1" opacity="0.7" />

          {/* Backpack straps hint */}
          <path d="M52 84 L50 112" stroke="#4b7ca3" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          <path d="M88 84 L90 112" stroke="#4b7ca3" strokeWidth="4" strokeLinecap="round" opacity="0.7" />

          {/* Legs */}
          {isSitting ? (
            <g>
              {/* Cute sitting legs forward */}
              <rect x="44" y="114" width="16" height="22" rx="8" fill="url(#toyBodyGrad)" transform="rotate(-22 52 118)" />
              <rect x="80" y="114" width="16" height="22" rx="8" fill="url(#toyBodyGrad)" transform="rotate(22 88 118)" />
            </g>
          ) : (
            <>
              <g className={isWalking || isRunning ? 'animate-clover-leg-l' : ''}>
                <rect x="52" y="112" width="14" height="26" rx="7" fill="url(#toyBodyGrad)" />
              </g>
              <g className={isWalking || isRunning ? 'animate-clover-leg-r' : ''}>
                <rect x="74" y="112" width="14" height="26" rx="7" fill="url(#toyBodyGrad)" />
              </g>
            </>
          )}

          {/* Torso */}
          <rect x="48" y="80" width="44" height="40" rx="18" fill="url(#toyBodyGrad)" />

          {/* Left Mitten Arm */}
          <path
            d={
              isHappy
                ? 'M49 88 Q26 68 30 54'
                : isHolding
                  ? 'M49 90 Q46 104 60 103'
                  : isRunning
                    ? 'M49 90 Q30 98 28 110'
                    : 'M49 88 Q34 102 38 115'
            }
            stroke="url(#toyBodyGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />

          {/* Right Mitten Arm */}
          <path
            d={
              isWaving || isHappy
                ? 'M91 88 Q112 68 108 52'
                : isHolding
                  ? 'M91 90 Q94 104 80 103'
                  : isRunning
                    ? 'M91 90 Q112 80 114 68'
                    : 'M91 88 Q106 102 102 115'
            }
            stroke="url(#toyBodyGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
            className={isWaving ? 'animate-clover-wave' : ''}
          />

          {/* Holding Golden Star */}
          {isHolding && (
            <g transform="translate(70, 102)">
              <polygon
                points="0,-13 4,-4 13,-4 6,2 8,11 0,6 -8,11 -6,2 -13,-4 -4,-4"
                fill="url(#starGlow)"
                stroke="#f59e0b"
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* 3D Soft-Blue Rounded Triangle Head */}
          <path
            d="M70 10 C86 10 118 52 118 70 C118 84 96 86 70 86 C44 86 22 84 22 70 C22 52 54 10 70 10 Z"
            fill="url(#toyHeadGrad)"
          />

          {/* Eyes */}
          {activeAction === 'sleeping' ? (
            <>
              <path d="M44 58 Q52 63 60 58" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M80 58 Q88 63 96 58" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
              <text x="106" y="34" fontSize="14" fontWeight="bold" fill="#64748b" className="animate-clover-zzz">
                Z
              </text>
              <text x="118" y="22" fontSize="11" fontWeight="bold" fill="#94a3b8" className="animate-clover-zzz">
                z
              </text>
            </>
          ) : isHappy ? (
            <>
              <path d="M44 58 Q52 48 60 58" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              <path d="M80 58 Q88 48 96 58" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" fill="none" />
              <polygon points="30,24 32,29 37,31 32,33 30,38 28,33 23,31 28,29" fill="#fbbf24" />
              <polygon points="110,24 112,29 117,31 112,33 110,38 108,33 103,31 108,29" fill="#fbbf24" />
            </>
          ) : (
            <g className="animate-clover-blink">
              {/* Eye whites */}
              <ellipse cx="52" cy="56" rx="10" ry="9" fill="#ffffff" />
              <ellipse cx="88" cy="56" rx="10" ry="9" fill="#ffffff" />
              {/* Eyelid top curve */}
              <path
                d={activeAction === 'sad' ? 'M41 53 L63 50' : 'M41 50 Q52 43 63 50'}
                stroke="#334155"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={activeAction === 'sad' ? 'M77 50 L99 53' : 'M77 50 Q88 43 99 50'}
                stroke="#334155"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Pupils */}
              <circle cx={isRunning ? 55 : 52} cy="57" r="5.5" fill="#0f172a" />
              <circle cx={isRunning ? 91 : 88} cy="57" r="5.5" fill="#0f172a" />
              <circle cx={isRunning ? 53 : 50} cy="54.5" r="2" fill="#ffffff" />
              <circle cx={isRunning ? 89 : 86} cy="54.5" r="2" fill="#ffffff" />
            </g>
          )}

          {/* Mouth */}
          {isHappy ? (
            <path d="M58 68 Q70 80 82 68 Z" fill="#1e293b" />
          ) : activeAction === 'sad' ? (
            <path d="M58 75 Q70 67 82 75" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
          ) : activeAction === 'waking' ? (
            <ellipse cx="70" cy="72" rx="5" ry="6" fill="#1e293b" />
          ) : (
            <path d="M58 70 Q70 76 82 69" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
          )}
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-chrome-text leading-tight flex items-center gap-1.5">
          <span>Toy Buddy</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-700 font-medium capitalize">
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
