import { useState } from 'react'
import clsx from 'clsx'

export type BuddyMood = 'idle' | 'happy' | 'thinking' | 'sad' | 'excited'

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

const MOOD_LABELS: Record<BuddyMood, string> = {
  idle: 'Waking up & ready!',
  happy: 'Walking along with you',
  thinking: 'Running on your task...',
  sad: 'Oh no — let me help fix it',
  excited: 'Woohoo! Everything works!',
}

export default function CloverBuddy({
  mood = 'idle',
  size = 56,
  label,
}: {
  mood?: BuddyMood
  size?: number
  label?: string
}) {
  const [clicked, setClicked] = useState(false)
  const effectiveMood: BuddyMood = clicked ? 'excited' : mood
  const isMoving = effectiveMood === 'happy' || effectiveMood === 'thinking' || effectiveMood === 'excited'
  const isRunning = effectiveMood === 'thinking' || effectiveMood === 'excited'

  return (
    <button
      type="button"
      onClick={() => {
        setClicked(true)
        setTimeout(() => setClicked(false), 1600)
      }}
      title="Click Clover Buddy to interact!"
      className="inline-flex items-center gap-2.5 select-none text-left group cursor-pointer focus:outline-none"
    >
      <div
        className={clsx(
          'relative flex items-center justify-center transition-transform duration-300',
          isRunning ? 'animate-clover-run' : isMoving ? 'animate-clover-walk' : 'group-hover:-translate-y-0.5',
          effectiveMood === 'sad' && 'translate-y-0.5 opacity-90'
        )}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 120 140" className="w-full h-full drop-shadow-sm">
          {/* Ground shadow */}
          <ellipse cx="60" cy="133" rx="24" ry="4.5" fill="#cbd5e1" opacity="0.75" />

          {/* Legs (animated walking/running) */}
          <g className={isMoving ? 'animate-clover-leg-l' : ''}>
            <rect x="46" y="102" width="10" height="24" rx="5" fill="#1e293b" />
            <ellipse cx="49" cy="127" rx="7" ry="4" fill="#059669" />
          </g>
          <g className={isMoving ? 'animate-clover-leg-r' : ''}>
            <rect x="64" y="102" width="10" height="24" rx="5" fill="#1e293b" />
            <ellipse cx="69" cy="127" rx="7" ry="4" fill="#059669" />
          </g>

          {/* Left Arm */}
          <path
            d={
              effectiveMood === 'excited'
                ? 'M40 74 Q24 56 26 44'
                : effectiveMood === 'sad'
                  ? 'M40 76 Q33 96 36 105'
                  : 'M40 74 Q28 88 33 99'
            }
            stroke="#f5c6a5"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
            className={effectiveMood === 'excited' ? 'animate-clover-wave' : ''}
          />

          {/* Right Arm */}
          <path
            d={
              effectiveMood === 'excited' || effectiveMood === 'happy'
                ? 'M80 74 Q96 58 94 46'
                : effectiveMood === 'sad'
                  ? 'M80 76 Q87 96 84 105'
                  : 'M80 74 Q92 88 87 99'
            }
            stroke="#f5c6a5"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
            className={effectiveMood === 'happy' || effectiveMood === 'excited' ? 'animate-clover-wave' : ''}
          />

          {/* Clover Emerald Hoodie Torso */}
          <rect x="40" y="68" width="40" height="38" rx="14" fill="#10b981" />
          {/* Little clover badge on chest */}
          <circle cx="60" cy="86" r="5" fill="#ecfdf5" opacity="0.9" />

          {/* Human Head */}
          <circle cx="60" cy="42" r="24" fill="#fbd3b6" stroke="#f3be98" strokeWidth="1.5" />

          {/* Hair */}
          <path
            d="M36 40 C36 20 50 14 62 15 C76 16 85 24 84 40 C80 30 70 26 58 27 C47 28 40 32 36 40 Z"
            fill="#1e293b"
          />

          {/* Rosy cheeks */}
          <ellipse cx="44" cy="48" rx="4" ry="2.2" fill="#fda4af" opacity="0.6" />
          <ellipse cx="76" cy="48" rx="4" ry="2.2" fill="#fda4af" opacity="0.6" />

          {/* Natural Blinking Eyes */}
          <g className="animate-clover-blink">
            {effectiveMood === 'sad' ? (
              <>
                <path d="M44 42 Q49 46 54 42" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                <path d="M66 42 Q71 46 76 42" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              </>
            ) : (
              <>
                <ellipse cx="49" cy="42" rx="4.2" ry="4.8" fill="#ffffff" />
                <ellipse cx="71" cy="42" rx="4.2" ry="4.8" fill="#ffffff" />
                <circle cx={effectiveMood === 'thinking' ? 50.5 : 49} cy="42.5" r="2.7" fill="#0f172a" />
                <circle cx={effectiveMood === 'thinking' ? 72.5 : 71} cy="42.5" r="2.7" fill="#0f172a" />
                <circle cx="48" cy="40.8" r="1" fill="#ffffff" />
                <circle cx="70" cy="40.8" r="1" fill="#ffffff" />
              </>
            )}
          </g>

          {/* Eyebrows */}
          <path
            d={effectiveMood === 'sad' ? 'M44 36 L54 34' : 'M44 35 Q49 32 54 35'}
            stroke="#1e293b"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={effectiveMood === 'sad' ? 'M66 34 L76 36' : 'M66 35 Q71 32 76 35'}
            stroke="#1e293b"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />

          {/* Mouth */}
          {effectiveMood === 'happy' || effectiveMood === 'excited' ? (
            <path d="M51 52 Q60 60 69 52" stroke="#9f1239" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          ) : effectiveMood === 'sad' ? (
            <path d="M52 57 Q60 51 68 57" stroke="#9f1239" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          ) : effectiveMood === 'thinking' ? (
            <circle cx="61" cy="54" r="2.4" fill="#9f1239" />
          ) : (
            <path d="M53 53 Q60 56 67 53" stroke="#9f1239" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          )}
        </svg>
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-chrome-text leading-tight flex items-center gap-1">
          <span>Clover Buddy</span>
          {isRunning && <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />}
        </div>
        <div className="text-[11px] text-chrome-text-secondary truncate">
          {clicked ? 'Hi there! Ready when you are!' : label || MOOD_LABELS[effectiveMood]}
        </div>
      </div>
    </button>
  )
}
