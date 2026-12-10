import type { ToyBuddyAnimal } from './toyBuddyData'

interface ToyBuddySvgProps {
  animal: ToyBuddyAnimal
  action: string
  isSide?: boolean
  isBack?: boolean
  isSitting?: boolean
  isMoving?: boolean
  isRunning?: boolean
  isHappy?: boolean
  isWaving?: boolean
  isHolding?: boolean
  isSad?: boolean
}

interface Palette {
  body: string
  bodyDark: string
  stroke: string
  belly: string
  earInner: string
  cheek: string
}

const PALETTES: Record<ToyBuddyAnimal, Palette> = {
  elephant: { body: '#9ab5cf', bodyDark: '#7795b3', stroke: '#5b7896', belly: '#c9dbed', earInner: '#f7c4cf', cheek: '#f497a9' },
  fox: { body: '#ea7a3d', bodyDark: '#c95c24', stroke: '#8c3c14', belly: '#fff5e6', earInner: '#472d1e', cheek: '#f497a9' },
  tiger: { body: '#f59f42', bodyDark: '#d97c24', stroke: '#7a3f11', belly: '#fff2db', earInner: '#f7c4cf', cheek: '#f497a9' },
  panda: { body: '#ffffff', bodyDark: '#e2e8f0', stroke: '#334155', belly: '#f8fafc', earInner: '#2d3138', cheek: '#f497a9' },
  lion: { body: '#f7c552', bodyDark: '#dfa230', stroke: '#8c5a14', belly: '#fff0c2', earInner: '#e8a84a', cheek: '#f497a9' },
  hippo: { body: '#bfb2cc', bodyDark: '#9e8fb0', stroke: '#6c5d80', belly: '#e2d9ec', earInner: '#e8c4d8', cheek: '#f497a9' },
  bear: { body: '#c89260', bodyDark: '#a67040', stroke: '#6e4522', belly: '#ebd0b0', earInner: '#e8b992', cheek: '#f497a9' },
  monkey: { body: '#a66b43', bodyDark: '#854f2b', stroke: '#543018', belly: '#edd0af', earInner: '#edd0af', cheek: '#f497a9' },
  penguin: { body: '#3a4e6b', bodyDark: '#26364d', stroke: '#1b2738', belly: '#ffffff', earInner: '#3a4e6b', cheek: '#f497a9' },
  bunny: { body: '#fae3d9', bodyDark: '#ecc4b4', stroke: '#a67d6d', belly: '#fff5f0', earInner: '#f5b8c2', cheek: '#f497a9' },
}

export default function ToyBuddySvg({
  animal,
  action,
  isSide = false,
  isBack = false,
  isSitting = false,
  isMoving = false,
  isRunning = false,
  isHappy = false,
  isWaving = false,
  isHolding = false,
  isSad = false,
}: ToyBuddySvgProps) {
  const p = PALETTES[animal]
  const isSleeping = action === 'sleeping' || action === 'bubble_nap' || action === 'snore_flutter'

  // 1. Drama-Filled Faceplant (Fox / any buddy)
  if (action === 'faceplant') {
    return (
      <svg viewBox="0 0 150 155" className="w-full h-full drop-shadow-md">
        <ellipse cx="75" cy="126" rx="52" ry="8" fill="#cbd5e1" opacity="0.55" />
        {/* Splayed flat body */}
        <ellipse cx="72" cy="112" rx="40" ry="15" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        {/* Splayed arms & legs */}
        <ellipse cx="32" cy="118" rx="12" ry="6" fill={p.bodyDark} stroke={p.stroke} strokeWidth="1.1" />
        <ellipse cx="112" cy="116" rx="13" ry="6" fill={p.bodyDark} stroke={p.stroke} strokeWidth="1.1" />
        {/* Askew yellow star backpack */}
        <g transform="translate(68, 92) rotate(-14)">
          <rect x="-15" y="-10" width="30" height="20" rx="7" fill="#f5c451" stroke="#c98e23" strokeWidth="1.2" />
          <polygon points="0,-5 2,0 7,0 3,3 4,8 0,5 -4,8 -3,3 -7,0 -2,0" fill="#fff4d9" />
        </g>
        {/* Puffy / perky tail sticking up */}
        <path d="M35 106 Q16 86 24 68 Q36 74 42 98 Z" fill={p.body} stroke={p.stroke} strokeWidth="1.2" />
        {animal === 'fox' && <circle cx="24" cy="70" r="6" fill="#fff6e8" />}
        {/* Head flat on desk */}
        <ellipse cx="102" cy="108" rx="22" ry="18" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        {/* Perky ears sticking up */}
        <polygon points="88,92 94,70 103,89" fill={p.body} stroke={p.stroke} strokeWidth="1.2" />
        <polygon points="104,90 113,70 119,92" fill={p.body} stroke={p.stroke} strokeWidth="1.2" />
        {/* One cheekily peeking eye */}
        <ellipse cx="111" cy="109" rx="5.5" ry="4.5" fill="#ffffff" />
        <circle cx="113" cy="109" r="2.8" fill="#0f172a" />
        {/* Comic Zzz */}
        <text x="118" y="68" fontSize="13" fontWeight="bold" fill="#856038" className="animate-clover-zzz">
          Zzz
        </text>
      </svg>
    )
  }

  // 2. Glass-Smudge "Are You There?" (Elephant / any buddy)
  if (action === 'glass_tap') {
    return (
      <svg viewBox="0 0 150 155" className="w-full h-full drop-shadow-md">
        {/* Squished body behind glass */}
        <rect x="46" y="84" width="58" height="46" rx="22" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        <ellipse cx="75" cy="108" rx="18" ry="14" fill={p.belly} />
        {/* Ears squished wide */}
        <ellipse cx="26" cy="54" rx="22" ry="26" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        <ellipse cx="28" cy="55" rx="14" ry="18" fill={p.earInner} />
        <ellipse cx="124" cy="54" rx="22" ry="26" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        <ellipse cx="122" cy="55" rx="14" ry="18" fill={p.earInner} />
        {/* Head squished flat */}
        <ellipse cx="75" cy="56" rx="38" ry="34" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        {/* Foggy glass smudge */}
        <ellipse cx="75" cy="68" rx="26" ry="16" fill="#ffffff" opacity="0.45" />
        {/* Big goofy wide eyes staring at user */}
        <ellipse cx="58" cy="50" rx="10" ry="11" fill="#ffffff" stroke={p.stroke} strokeWidth="1" />
        <ellipse cx="92" cy="50" rx="10" ry="11" fill="#ffffff" stroke={p.stroke} strokeWidth="1" />
        <circle cx="59" cy="51" r="5.5" fill="#0f172a" />
        <circle cx="91" cy="51" r="5.5" fill="#0f172a" />
        <circle cx="57" cy="48" r="2.2" fill="#ffffff" />
        <circle cx="89" cy="48" r="2.2" fill="#ffffff" />
        {/* Squished nose / trunk */}
        {animal === 'elephant' ? (
          <path d="M71 60 Q75 78 86 73" stroke={p.bodyDark} strokeWidth="11" strokeLinecap="round" fill="none" />
        ) : (
          <ellipse cx="75" cy="65" rx="10" ry="7" fill={p.belly} stroke={p.stroke} strokeWidth="1" />
        )}
        {/* Stubby paws pressed flat against glass */}
        <circle cx="43" cy="76" r="10" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        <circle cx="107" cy="76" r="10" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        {/* Screen glass reflection overlay */}
        <rect x="12" y="10" width="126" height="132" rx="16" fill="none" stroke="#9C7448" strokeWidth="2" opacity="0.45" />
        <path d="M22 24 L48 16" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
      </svg>
    )
  }

  // 3. Backpack Mystery Dig (Bear / any buddy)
  if (action === 'backpack_rummage') {
    return (
      <svg viewBox="0 0 150 155" className="w-full h-full drop-shadow-md">
        <ellipse cx="75" cy="138" rx="46" ry="7" fill="#cbd5e1" opacity="0.6" />
        {/* Open Yellow Star Backpack on the floor */}
        <rect x="44" y="76" width="62" height="52" rx="16" fill="#f5c451" stroke="#c98e23" strokeWidth="1.6" />
        <ellipse cx="75" cy="82" rx="24" ry="10" fill="#7a4f12" />
        <polygon points="75,98 78,104 84,104 79,108 81,114 75,110 69,114 71,108 66,104 72,104" fill="#fff4d9" />
        {/* Buddy rear + wiggling stubby legs & tail sticking out */}
        <ellipse cx="75" cy="68" rx="22" ry="19" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
        <circle cx="75" cy="54" r="6" fill={p.belly} stroke={p.stroke} strokeWidth="1" />
        <g className="animate-clover-leg-l">
          <rect x="55" y="34" width="14" height="24" rx="7" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(-18 62 46)" />
        </g>
        <g className="animate-clover-leg-r">
          <rect x="81" y="34" width="14" height="24" rx="7" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(18 88 46)" />
        </g>
        {/* Scattered hilarious props */}
        {/* Rubber duck */}
        <g transform="translate(26, 122)">
          <circle cx="0" cy="0" r="8" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
          <polygon points="7,-2 13,0 7,2" fill="#f97316" />
        </g>
        {/* Single mismatched boot */}
        <path d="M114 114 L124 114 L124 126 L133 126 L133 132 L114 132 Z" fill="#8b5cf6" stroke="#5b21b6" strokeWidth="1" />
        {/* Watermelon slice */}
        <path d="M18 96 Q28 110 38 96 Z" fill="#f43f5e" stroke="#881337" strokeWidth="1.5" />
        {/* Old key */}
        <g transform="translate(122, 92) rotate(25)">
          <circle cx="0" cy="0" r="5" fill="none" stroke="#d97706" strokeWidth="2.5" />
          <line x1="5" y1="0" x2="15" y2="0" stroke="#d97706" strokeWidth="2.5" />
        </g>
      </svg>
    )
  }

  // Standard Full-Body Render for all 10 Animals (Front / Side / Back + Antics!)
  return (
    <svg viewBox="0 0 150 155" className="w-full h-full drop-shadow-md">
      <defs>
        <radialGradient id={`star-${animal}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
      </defs>

      {/* 4. Floating Bubble Nap */}
      {action === 'bubble_nap' && (
        <circle
          cx="75"
          cy="78"
          r="66"
          fill="rgba(250, 245, 236, 0.45)"
          stroke="#C49B6C"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
      )}

      {/* Melting Puddle */}
      {action === 'melting_puddle' ? (
        <g>
          <ellipse cx="75" cy="128" rx="54" ry="16" fill={p.body} stroke={p.stroke} strokeWidth="1.2" />
          <g className="animate-clover-blink">
            <ellipse cx="59" cy="124" rx="7.5" ry="7" fill="#ffffff" />
            <ellipse cx="91" cy="124" rx="7.5" ry="7" fill="#ffffff" />
            <circle cx="59" cy="125" r="4.2" fill="#0f172a" />
            <circle cx="91" cy="125" r="4.2" fill="#0f172a" />
          </g>
        </g>
      ) : (
        <>
          <ellipse cx="75" cy="144" rx={isSitting ? 34 : 28} ry="5" fill="#cbd5e1" opacity="0.55" />

          {/* Animal Tail */}
          {!isBack && (
            <>
              {animal === 'fox' ? (
                <g>
                  <path d="M52 115 Q24 114 20 92 Q32 90 48 106 Z" fill={p.body} stroke={p.stroke} strokeWidth="1.2" />
                  <circle cx="22" cy="94" r="6" fill="#fff6e8" />
                </g>
              ) : animal === 'monkey' || animal === 'tiger' || animal === 'lion' ? (
                <path
                  d="M52 114 Q30 112 28 94 Q28 84 36 86"
                  stroke={p.bodyDark}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : animal === 'bunny' ? (
                <circle cx="46" cy="116" r="6" fill="#ffffff" stroke={p.stroke} strokeWidth="1" />
              ) : (
                <path d="M51 114 Q36 112 34 103" stroke={p.bodyDark} strokeWidth="3.5" strokeLinecap="round" fill="none" />
              )}
            </>
          )}

          {/* Legs */}
          {isSitting || isSleeping || action === 'dramatic_sulk' || action === 'confetti_cannon' ? (
            <g>
              <rect x="45" y="114" width="18" height="24" rx="9" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(-24 54 122)" />
              <rect x="87" y="114" width="18" height="24" rx="9" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(24 96 122)" />
            </g>
          ) : (
            <>
              <g className={isMoving || action === 'tickle_panic' ? 'animate-clover-leg-l' : ''}>
                <rect
                  x={isSide ? 64 : 54}
                  y="113"
                  width="16"
                  height="27"
                  rx="8"
                  fill={animal === 'panda' ? '#2d3138' : animal === 'penguin' ? '#f59e0b' : p.body}
                  stroke={p.stroke}
                  strokeWidth="1.2"
                />
              </g>
              <g className={isMoving || action === 'tickle_panic' ? 'animate-clover-leg-r' : ''}>
                <rect
                  x={isSide ? 71 : 80}
                  y="113"
                  width="16"
                  height="27"
                  rx="8"
                  fill={animal === 'panda' ? '#2d3138' : animal === 'penguin' ? '#f59e0b' : p.body}
                  stroke={p.stroke}
                  strokeWidth="1.2"
                />
              </g>
            </>
          )}

          {/* Yellow Star Backpack behind shoulders */}
          <rect
            x={isBack ? 53 : isSide ? 42 : 49}
            y="83"
            width={isBack ? 44 : isSide ? 18 : 52}
            height="30"
            rx="10"
            fill="#f5c451"
            stroke="#c98e23"
            strokeWidth="1.2"
          />

          {/* Torso */}
          {action === 'giant_snack' ? (
            <circle cx="75" cy="100" r="32" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />
          ) : (
            <>
              <rect
                x={isSide ? 56 : 52}
                y="82"
                width={isSide ? 36 : 46}
                height="40"
                rx="19"
                fill={p.body}
                stroke={p.stroke}
                strokeWidth="1.3"
              />
              {!isBack && !isSide && (
                <ellipse cx="75" cy="105" rx="14" ry="13" fill={p.belly} />
              )}
              {animal === 'tiger' && !isBack && (
                <>
                  <path d="M53 92 L60 94" stroke="#4a2c18" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M97 92 L90 94" stroke="#4a2c18" strokeWidth="2.5" strokeLinecap="round" />
                </>
              )}
              {animal === 'panda' && !isBack && (
                <rect x="52" y="83" width="46" height="9" rx="4" fill="#2d3138" />
              )}
            </>
          )}

          {/* Yellow Backpack Star on Back OR Straps on Front */}
          {isBack ? (
            <>
              <path d="M56 85 L52 108" stroke="#e5a93b" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M94 85 L98 108" stroke="#e5a93b" strokeWidth="4.5" strokeLinecap="round" />
              <polygon points="75,92 77,97 82,97 78,100 79,105 75,102 71,105 72,100 68,97 73,97" fill="#fff4d9" />
            </>
          ) : !isSide ? (
            <>
              <path d="M57 84 Q55 96 58 106" stroke="#f5c451" strokeWidth="4" strokeLinecap="round" fill="none" />
              <path d="M93 84 Q95 96 92 106" stroke="#f5c451" strokeWidth="4" strokeLinecap="round" fill="none" />
              <polygon points="94,95 96,99 100,99 97,102 98,106 94,104 90,106 91,102 88,99 92,99" fill="#f5c451" stroke="#c98e23" strokeWidth="0.7" />
            </>
          ) : null}

          {/* Arms */}
          {!isSide && (
            <path
              d={
                isHappy || action === 'high_five'
                  ? 'M53 90 Q30 70 34 56'
                  : isHolding || action === 'bubblegum'
                    ? 'M53 92 Q50 105 64 104'
                    : action === 'ninja' || action === 'gasp_faint'
                      ? 'M53 90 Q42 74 58 68'
                      : 'M53 90 Q38 104 42 117'
              }
              stroke={animal === 'panda' ? '#2d3138' : p.body}
              strokeWidth="12"
              strokeLinecap="round"
              fill="none"
            />
          )}
          <path
            d={
              isWaving || isHappy || action === 'moonwalk' || action === 'high_five'
                ? 'M97 90 Q118 70 114 54'
                : isHolding || action === 'bubblegum'
                  ? 'M97 92 Q100 105 86 104'
                  : action === 'ninja' || action === 'gasp_faint'
                    ? 'M97 90 Q108 74 92 68'
                    : isSide
                      ? 'M76 90 Q86 104 82 116'
                      : 'M97 90 Q112 104 108 117'
            }
            stroke={animal === 'panda' ? '#2d3138' : p.body}
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
            className={isWaving || action === 'high_five' || action === 'moonwalk' ? 'animate-clover-wave' : ''}
          />

          {/* Holding Golden Star */}
          {isHolding && (
            <g transform="translate(75, 103)">
              <polygon
                points="0,-13 4,-4 13,-4 6,2 8,11 0,6 -8,11 -6,2 -13,-4 -4,-4"
                fill={`url(#star-${animal})`}
                stroke="#f59e0b"
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* Lion Mane */}
          {animal === 'lion' && (
            <circle cx={isSide ? 76 : 75} cy="53" r="39" fill="#d98a2b" stroke="#8c5a14" strokeWidth="1.3" />
          )}

          {/* Ears by Animal Type */}
          {animal === 'elephant' ? (
            isSide ? (
              <g>
                <ellipse cx="52" cy="52" rx="18" ry="24" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(-10 52 52)" />
                <ellipse cx="54" cy="53" rx="11" ry="16" fill={p.earInner} transform="rotate(-10 54 53)" />
              </g>
            ) : (
              <g>
                <ellipse cx="32" cy="52" rx="22" ry="25" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(-14 32 52)" />
                {!isBack && <ellipse cx="33" cy="53" rx="14" ry="17" fill={p.earInner} transform="rotate(-14 33 53)" />}
                <ellipse cx="118" cy="52" rx="22" ry="25" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(14 118 52)" />
                {!isBack && <ellipse cx="117" cy="53" rx="14" ry="17" fill={p.earInner} transform="rotate(14 117 53)" />}
              </g>
            )
          ) : animal === 'bunny' ? (
            <g>
              <ellipse cx="55" cy="20" rx="10" ry="22" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(-14 55 20)" />
              {!isBack && <ellipse cx="55" cy="21" rx="5.5" ry="15" fill={p.earInner} transform="rotate(-14 55 21)" />}
              <ellipse cx="95" cy="20" rx="10" ry="22" fill={p.body} stroke={p.stroke} strokeWidth="1.2" transform="rotate(14 95 20)" />
              {!isBack && <ellipse cx="95" cy="21" rx="5.5" ry="15" fill={p.earInner} transform="rotate(14 95 21)" />}
            </g>
          ) : animal === 'fox' ? (
            <g>
              <polygon points="42,40 46,12 67,29" fill={p.body} stroke={p.stroke} strokeWidth="1.2" />
              {!isBack && <polygon points="48,36 50,18 62,30" fill={p.earInner} />}
              <polygon points="108,40 104,12 83,29" fill={p.body} stroke={p.stroke} strokeWidth="1.2" />
              {!isBack && <polygon points="102,36 100,18 88,30" fill={p.earInner} />}
            </g>
          ) : animal !== 'penguin' ? (
            <g>
              <circle cx="48" cy="30" r={animal === 'monkey' ? 13 : 11} fill={animal === 'panda' ? '#2d3138' : p.body} stroke={p.stroke} strokeWidth="1.2" />
              {!isBack && <circle cx="48" cy="30" r="6" fill={p.earInner} />}
              <circle cx="102" cy="30" r={animal === 'monkey' ? 13 : 11} fill={animal === 'panda' ? '#2d3138' : p.body} stroke={p.stroke} strokeWidth="1.2" />
              {!isBack && <circle cx="102" cy="30" r="6" fill={p.earInner} />}
            </g>
          ) : null}

          {/* Head */}
          <ellipse cx={isSide ? 78 : 75} cy="54" rx={isSide ? 29 : 34} ry="31" fill={p.body} stroke={p.stroke} strokeWidth="1.3" />

          {/* Tiger Forehead Stripes */}
          {animal === 'tiger' && !isBack && (
            <>
              <path d="M75 24 L75 34" stroke="#4a2c18" strokeWidth="3" strokeLinecap="round" />
              <path d="M66 26 L68 33" stroke="#4a2c18" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M84 26 L82 33" stroke="#4a2c18" strokeWidth="2.5" strokeLinecap="round" />
            </>
          )}

          {/* Face */}
          {!isBack && action !== 'dramatic_sulk' && (
            <>
              {/* Fox / Monkey / Penguin / Hippo Facial Mask */}
              {animal === 'fox' && (
                <path d="M43 56 Q75 44 107 56 Q104 83 75 84 Q46 83 43 56 Z" fill="#fff5e6" />
              )}
              {(animal === 'monkey' || animal === 'penguin') && (
                <ellipse cx="75" cy="58" rx="25" ry="21" fill={p.belly} />
              )}
              {animal === 'panda' && (
                <>
                  <ellipse cx="59" cy="50" rx="10" ry="11" fill="#2d3138" transform="rotate(-14 59 50)" />
                  <ellipse cx="91" cy="50" rx="10" ry="11" fill="#2d3138" transform="rotate(14 91 50)" />
                </>
              )}

              {/* Cheeks */}
              {!isSide && (
                <>
                  <ellipse cx="51" cy="62" rx="5" ry="3" fill={p.cheek} opacity="0.55" />
                  <ellipse cx="99" cy="62" rx="5" ry="3" fill={p.cheek} opacity="0.55" />
                </>
              )}

              {/* Eyes */}
              {isSleeping ? (
                <>
                  <path d="M52 52 Q59 57 66 52" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                  <path d="M84 52 Q91 57 98 52" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                  <text x="112" y="28" fontSize="14" fontWeight="bold" fill="#64748b" className="animate-clover-zzz">
                    Zzz
                  </text>
                </>
              ) : isHappy ? (
                <>
                  <path d="M52 52 Q59 44 66 52" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" fill="none" />
                  <path d="M84 52 Q91 44 98 52" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" fill="none" />
                  <polygon points="30,20 32,25 37,27 32,29 30,34 28,29 23,27 28,25" fill="#fbbf24" />
                  <polygon points="120,20 122,25 127,27 122,29 120,34 118,29 113,27 118,25" fill="#fbbf24" />
                </>
              ) : action === 'dizzy_wobble' || action === 'spin_dizzy' || action === 'worm_fail' ? (
                <>
                  <text x="51" y="56" fontSize="14" fontWeight="bold" fill="#0f172a">@</text>
                  <text x="85" y="56" fontSize="14" fontWeight="bold" fill="#0f172a">@</text>
                </>
              ) : action === 'champion_strut' ? (
                <g>
                  <rect x="46" y="43" width="24" height="13" rx="4" fill="#0f172a" />
                  <rect x="80" y="43" width="24" height="13" rx="4" fill="#0f172a" />
                  <line x1="70" y1="49" x2="80" y2="49" stroke="#0f172a" strokeWidth="3" />
                </g>
              ) : (
                <g className="animate-clover-blink">
                  <ellipse cx="59" cy="50" rx="7.2" ry="7.8" fill="#ffffff" />
                  <ellipse cx="91" cy="50" rx="7.2" ry="7.8" fill="#ffffff" />
                  <circle cx={isRunning ? 61 : 59} cy="51" r="4.6" fill="#0f172a" />
                  <circle cx={isRunning ? 93 : 91} cy="51" r="4.6" fill="#0f172a" />
                  <circle cx="57.5" cy="48.5" r="1.8" fill="#ffffff" />
                  <circle cx="89.5" cy="48.5" r="1.8" fill="#ffffff" />
                </g>
              )}

              {/* Snout / Beak / Trunk */}
              {animal === 'elephant' ? (
                <>
                  <path d="M63 66 Q58 72 60 76 Q65 73 67 68 Z" fill="#fff4d9" stroke="#d4c39c" strokeWidth="0.9" />
                  <path d="M87 66 Q92 72 90 76 Q85 73 83 68 Z" fill="#fff4d9" stroke="#d4c39c" strokeWidth="0.9" />
                  <path d="M71 57 Q71 76 81 79 Q87 79 86 73" stroke={p.body} strokeWidth="9.5" strokeLinecap="round" fill="none" />
                </>
              ) : animal === 'penguin' ? (
                <polygon points="69,58 81,58 75,67" fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
              ) : animal === 'hippo' ? (
                <g>
                  <ellipse cx="75" cy="67" rx="20" ry="12" fill={p.belly} stroke={p.stroke} strokeWidth="1.1" />
                  <circle cx="67" cy="64" r="2.2" fill={p.stroke} />
                  <circle cx="83" cy="64" r="2.2" fill={p.stroke} />
                </g>
              ) : (
                <g>
                  <ellipse cx="75" cy="64" rx="11" ry="8" fill={p.belly} />
                  <ellipse cx="75" cy="61" rx="4.5" ry="3.2" fill="#1e293b" />
                  {isSad ? (
                    <path d="M69 72 Q75 67 81 72" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" fill="none" />
                  ) : (
                    <path d="M68 68 Q75 74 82 68" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" fill="none" />
                  )}
                </g>
              )}
            </>
          )}

          {/* 5. Ninja Stealth Fail: Tiny 3-inch Potted Succulent in front */}
          {action === 'ninja' && (
            <g transform="translate(75, 118)">
              <polygon points="-11,8 11,8 8,24 -8,24" fill="#d97757" stroke="#9a4b30" strokeWidth="1.2" />
              <ellipse cx="0" cy="4" rx="11" ry="5" fill="#6b9e78" />
              <ellipse cx="-5" cy="0" rx="5" ry="7" fill="#7cb389" />
              <ellipse cx="5" cy="0" rx="5" ry="7" fill="#7cb389" />
            </g>
          )}

          {/* 4. Giant Bubblegum Lift-Off (3x bubble) */}
          {action === 'bubblegum' && (
            <g>
              <circle cx="75" cy="36" r="34" fill="rgba(244, 114, 182, 0.55)" stroke="#db2777" strokeWidth="2" />
              <ellipse cx="62" cy="22" rx="9" ry="5" fill="#ffffff" opacity="0.55" transform="rotate(-25 62 22)" />
              <rect x="26" y="18" width="5" height="5" fill="#fbbf24" transform="rotate(25 28 20)" />
            </g>
          )}

          {/* 6. Confetti Cannon Recoil (Popper + Blue confetti on nose!) */}
          {action === 'confetti_cannon' && (
            <>
              <circle cx="75" cy="61" r="3.5" fill="#3b82f6" />
              <polygon points="104,96 118,86 114,102" fill="#f43f5e" />
              <circle cx="28" cy="24" r="3.5" fill="#fbbf24" />
              <circle cx="122" cy="26" r="3.5" fill="#3b82f6" />
              <polygon points="52,14 55,20 61,20 56,24 58,30 52,26 46,30 48,24 43,20 49,20" fill="#ec4899" />
              <polygon points="104,18 107,23 112,23 108,26 109,31 104,28 99,31 100,26 96,23 101,23" fill="#f59e0b" />
            </>
          )}
        </>
      )}
    </svg>
  )
}
