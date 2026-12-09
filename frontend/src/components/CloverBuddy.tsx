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
        <svg viewBox="0 0 150 155" className="w-full h-full drop-shadow-sm">
          <defs>
            <radialGradient id="eleHeadGrad" cx="42%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#c3d7ea" />
              <stop offset="60%" stopColor="#9ab5cf" />
              <stop offset="100%" stopColor="#7795b3" />
            </radialGradient>
            <linearGradient id="eleBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#b5cce2" />
              <stop offset="100%" stopColor="#7b99b7" />
            </linearGradient>
            <radialGradient id="eleBellyGrad" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#d7e5f2" />
              <stop offset="100%" stopColor="#adc3d9" />
            </radialGradient>
            <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </radialGradient>
          </defs>

          {/* Soft floor shadow */}
          <ellipse cx="75" cy="144" rx={isSitting ? 34 : 28} ry="5.5" fill="#cbd5e1" opacity="0.7" />

          {/* Cute Elephant Tail */}
          <path d="M51 114 Q36 112 34 103" stroke="#7795b3" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <ellipse cx="33" cy="102" rx="3.5" ry="2.5" fill="#5b7896" transform="rotate(-25 33 102)" />

          {/* Legs */}
          {isSitting ? (
            <g>
              <g transform="rotate(-22 54 122)">
                <rect x="44" y="114" width="18" height="24" rx="9" fill="url(#eleBodyGrad)" stroke="#5b7896" strokeWidth="1.2" />
                <ellipse cx="53" cy="133" rx="6" ry="4" fill="#d7e5f2" />
              </g>
              <g transform="rotate(22 96 122)">
                <rect x="88" y="114" width="18" height="24" rx="9" fill="url(#eleBodyGrad)" stroke="#5b7896" strokeWidth="1.2" />
                <ellipse cx="97" cy="133" rx="6" ry="4" fill="#d7e5f2" />
              </g>
            </g>
          ) : (
            <>
              <g className={isWalking || isRunning ? 'animate-clover-leg-l' : ''}>
                <rect x="54" y="113" width="16" height="27" rx="8" fill="url(#eleBodyGrad)" stroke="#5b7896" strokeWidth="1.2" />
                <circle cx="59" cy="138" r="1.6" fill="#e2e8f0" />
                <circle cx="64" cy="138" r="1.6" fill="#e2e8f0" />
              </g>
              <g className={isWalking || isRunning ? 'animate-clover-leg-r' : ''}>
                <rect x="80" y="113" width="16" height="27" rx="8" fill="url(#eleBodyGrad)" stroke="#5b7896" strokeWidth="1.2" />
                <circle cx="86" cy="138" r="1.6" fill="#e2e8f0" />
                <circle cx="91" cy="138" r="1.6" fill="#e2e8f0" />
              </g>
            </>
          )}

          {/* Yellow Backpack Peek Behind Shoulders */}
          <rect x="49" y="83" width="52" height="28" rx="10" fill="#f5c451" stroke="#c98e23" strokeWidth="1.2" />

          {/* Chubby Torso */}
          <rect x="52" y="82" width="46" height="40" rx="20" fill="url(#eleBodyGrad)" stroke="#5b7896" strokeWidth="1.3" />
          <ellipse cx="75" cy="105" rx="14" ry="13" fill="url(#eleBellyGrad)" />

          {/* Yellow Backpack Shoulder Straps */}
          <path d="M57 84 Q55 96 58 106" stroke="#f5c451" strokeWidth="4.2" strokeLinecap="round" fill="none" />
          <path d="M93 84 Q95 96 92 106" stroke="#f5c451" strokeWidth="4.2" strokeLinecap="round" fill="none" />

          {/* Left Arm */}
          <path
            d={
              isHappy
                ? 'M53 90 Q30 70 34 56'
                : isHolding
                  ? 'M53 92 Q50 105 64 104'
                  : isRunning
                    ? 'M53 92 Q34 100 32 112'
                    : 'M53 90 Q38 104 42 117'
            }
            stroke="url(#eleBodyGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />

          {/* Right Arm */}
          <path
            d={
              isWaving || isHappy
                ? 'M97 90 Q118 70 114 54'
                : isHolding
                  ? 'M97 92 Q100 105 86 104'
                  : isRunning
                    ? 'M97 92 Q118 82 120 70'
                    : 'M97 90 Q112 104 108 117'
            }
            stroke="url(#eleBodyGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
            className={isWaving ? 'animate-clover-wave' : ''}
          />

          {/* Holding Golden Star */}
          {isHolding && (
            <g transform="translate(75, 103)">
              <polygon
                points="0,-13 4,-4 13,-4 6,2 8,11 0,6 -8,11 -6,2 -13,-4 -4,-4"
                fill="url(#starGlow)"
                stroke="#f59e0b"
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* Big Floppy Elephant Ears */}
          <g>
            <ellipse cx="32" cy="52" rx="22" ry="25" fill="url(#eleHeadGrad)" stroke="#5b7896" strokeWidth="1.3" transform="rotate(-14 32 52)" />
            <ellipse cx="33" cy="53" rx="14" ry="17" fill="#f7c4cf" transform="rotate(-14 33 53)" />

            <ellipse cx="118" cy="52" rx="22" ry="25" fill="url(#eleHeadGrad)" stroke="#5b7896" strokeWidth="1.3" transform="rotate(14 118 52)" />
            <ellipse cx="117" cy="53" rx="14" ry="17" fill="#f7c4cf" transform="rotate(14 117 53)" />
          </g>

          {/* Cute Hair Tuft */}
          <path d="M72 20 Q75 11 80 18 Q84 13 83 22" stroke="#5b7896" strokeWidth="2.2" strokeLinecap="round" fill="none" />

          {/* Round Elephant Head */}
          <ellipse cx="75" cy="54" rx="34" ry="32" fill="url(#eleHeadGrad)" stroke="#5b7896" strokeWidth="1.3" />

          {/* Rosy Cheeks */}
          <ellipse cx="52" cy="62" rx="5.5" ry="3.2" fill="#f497a9" opacity="0.55" />
          <ellipse cx="98" cy="62" rx="5.5" ry="3.2" fill="#f497a9" opacity="0.55" />

          {/* Eyes */}
          {activeAction === 'sleeping' ? (
            <>
              <path d="M52 52 Q59 57 66 52" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <path d="M84 52 Q91 57 98 52" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              <text x="112" y="28" fontSize="14" fontWeight="bold" fill="#64748b" className="animate-clover-zzz">
                Z
              </text>
              <text x="124" y="16" fontSize="11" fontWeight="bold" fill="#94a3b8" className="animate-clover-zzz">
                z
              </text>
            </>
          ) : isHappy ? (
            <>
              <path d="M52 52 Q59 44 66 52" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M84 52 Q91 44 98 52" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" fill="none" />
              <polygon points="32,20 34,25 39,27 34,29 32,34 30,29 25,27 30,25" fill="#fbbf24" />
              <polygon points="118,20 120,25 125,27 120,29 118,34 116,29 111,27 116,25" fill="#fbbf24" />
            </>
          ) : (
            <g className="animate-clover-blink">
              <ellipse cx="59" cy="50" rx="7.5" ry="8" fill="#ffffff" />
              <ellipse cx="91" cy="50" rx="7.5" ry="8" fill="#ffffff" />
              <path
                d={activeAction === 'sad' ? 'M51 44 L66 41' : 'M51 42 Q59 37 67 42'}
                stroke="#475569"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={activeAction === 'sad' ? 'M84 41 L99 44' : 'M83 42 Q91 37 99 42'}
                stroke="#475569"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx={isRunning ? 61 : 59} cy="51" r="4.8" fill="#0f172a" />
              <circle cx={isRunning ? 93 : 91} cy="51" r="4.8" fill="#0f172a" />
              <circle cx={isRunning ? 59.5 : 57.5} cy="48.5" r="1.8" fill="#ffffff" />
              <circle cx={isRunning ? 91.5 : 89.5} cy="48.5" r="1.8" fill="#ffffff" />
            </g>
          )}

          {/* Small Cream Tusks */}
          <path d="M63 66 Q58 72 60 76 Q65 73 67 68 Z" fill="#fff4d9" stroke="#d4c39c" strokeWidth="0.9" />
          <path d="M87 66 Q92 72 90 76 Q85 73 83 68 Z" fill="#fff4d9" stroke="#d4c39c" strokeWidth="0.9" />

          {/* Mouth Smile */}
          {isHappy ? (
            <path d="M65 70 Q75 81 85 70 Z" fill="#e87c8a" stroke="#1e293b" strokeWidth="1.2" />
          ) : activeAction === 'sad' ? (
            <path d="M66 76 Q75 70 84 76" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : activeAction === 'waking' ? (
            <ellipse cx="75" cy="73" rx="4.5" ry="5" fill="#334155" />
          ) : (
            <path d="M66 71 Q75 77 84 71" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          )}

          {/* Cute Curved Elephant Trunk */}
          <path
            d={
              isHappy || isWaving
                ? 'M71 58 Q73 72 86 67 Q94 64 90 57'
                : activeAction === 'sleeping'
                  ? 'M71 58 Q68 74 58 74'
                  : 'M71 57 Q71 76 81 79 Q87 79 86 73'
            }
            stroke="url(#eleHeadGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={
              isHappy || isWaving
                ? 'M71 58 Q73 72 86 67 Q94 64 90 57'
                : activeAction === 'sleeping'
                  ? 'M71 58 Q68 74 58 74'
                  : 'M71 57 Q71 76 81 79 Q87 79 86 73'
            }
            stroke="#5b7896"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.45"
          />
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
