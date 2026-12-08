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
  idle: 'Ready to help',
  happy: 'Happy to assist!',
  thinking: 'Thinking...',
  sad: 'Oops, let me help fix that',
  excited: 'Woohoo! Let’s go!',
}

export default function CloverBuddy({
  mood = 'idle',
  size = 54,
  label,
}: {
  mood?: BuddyMood
  size?: number
  label?: string
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={clsx(
          'relative flex items-center justify-center transition-transform duration-300 ease-out',
          mood === 'happy' && 'animate-bounce',
          mood === 'excited' && '-translate-y-1 scale-105',
          mood === 'thinking' && 'animate-pulse',
          mood === 'sad' && 'translate-y-0.5 scale-95 opacity-90'
        )}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 120 140" className="w-full h-full drop-shadow-sm">
          {/* Ground shadow */}
          <ellipse cx="60" cy="132" rx="28" ry="5" fill="#cbd5e1" opacity="0.7" />

          {/* Body & arms */}
          <g className="transition-all duration-300">
            {/* Left Arm */}
            <path
              d={
                mood === 'excited' || mood === 'happy'
                  ? 'M38 78 Q20 62 24 50'
                  : mood === 'sad'
                    ? 'M38 80 Q32 102 35 112'
                    : 'M38 78 Q30 96 34 108'
              }
              stroke="#7896ab"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
            />
            {/* Right Arm */}
            <path
              d={
                mood === 'excited'
                  ? 'M82 78 Q100 62 96 50'
                  : mood === 'thinking'
                    ? 'M82 78 Q96 72 86 58'
                    : mood === 'sad'
                      ? 'M82 80 Q88 102 85 112'
                      : 'M82 78 Q90 96 86 108'
              }
              stroke="#7896ab"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
            />
            {/* Torso */}
            <rect x="40" y="72" width="40" height="36" rx="14" fill="#7c9eb5" />
            {/* Left Leg */}
            <rect x="44" y="102" width="12" height="26" rx="6" fill="#7192a8" />
            {/* Right Leg */}
            <rect x="64" y="102" width="12" height="26" rx="6" fill="#7192a8" />
          </g>

          {/* Rounded Triangle Head (matching reference toy) */}
          <path
            d="M60 8 C74 8 104 48 104 64 C104 76 86 78 60 78 C34 78 16 76 16 64 C16 48 46 8 60 8 Z"
            fill="#93b7d1"
            stroke="#7fa5c1"
            strokeWidth="2"
          />

          {/* Eyes */}
          {mood === 'sad' ? (
            <>
              <path d="M37 50 Q45 55 53 50" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M69 50 Q77 55 85 50" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
              <circle cx="45" cy="54" r="4" fill="#0f172a" />
              <circle cx="77" cy="54" r="4" fill="#0f172a" />
            </>
          ) : (
            <>
              {/* Eye whites */}
              <ellipse cx="45" cy="50" rx="10" ry="8" fill="#ffffff" />
              <ellipse cx="77" cy="50" rx="10" ry="8" fill="#ffffff" />
              {/* Eyebrows */}
              <path
                d={mood === 'thinking' ? 'M35 41 Q45 37 54 41' : 'M35 42 Q45 38 55 42'}
                stroke="#334155"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={mood === 'thinking' ? 'M68 39 Q77 35 87 40' : 'M67 42 Q77 38 87 42'}
                stroke="#334155"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              {/* Pupils */}
              <circle cx={mood === 'thinking' ? 48 : 45} cy={mood === 'thinking' ? 48 : 51} r="5.2" fill="#0f172a" />
              <circle cx={mood === 'thinking' ? 80 : 77} cy={mood === 'thinking' ? 48 : 51} r="5.2" fill="#0f172a" />
              {/* Eye sparkle when happy/excited */}
              {(mood === 'happy' || mood === 'excited') && (
                <>
                  <circle cx="43" cy="49" r="1.8" fill="#ffffff" />
                  <circle cx="75" cy="49" r="1.8" fill="#ffffff" />
                </>
              )}
            </>
          )}

          {/* Mouth */}
          {mood === 'happy' || mood === 'excited' ? (
            <path d="M47 63 Q61 72 75 62" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
          ) : mood === 'sad' ? (
            <path d="M48 68 Q61 61 74 68" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" fill="none" />
          ) : mood === 'thinking' ? (
            <circle cx="62" cy="64" r="3.2" fill="#334155" />
          ) : (
            <path d="M48 64 L72 63 Q75 63 74 60" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          )}

          {/* Happy sparkles */}
          {mood === 'excited' && (
            <>
              <circle cx="18" cy="24" r="3" fill="#10b981" />
              <circle cx="102" cy="22" r="3.5" fill="#10b981" />
            </>
          )}
        </svg>
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-chrome-text leading-tight">Clover Buddy</div>
        <div className="text-[11px] text-chrome-text-secondary truncate">{label || MOOD_LABELS[mood]}</div>
      </div>
    </div>
  )
}
