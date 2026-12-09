export default function CloverLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Orbital ring */}
      <ellipse
        cx="32"
        cy="32"
        rx="26"
        ry="12"
        transform="rotate(-24 32 32)"
        stroke="#A3E635"
        strokeWidth="2.2"
        strokeOpacity="0.85"
      />
      {/* Four-leaf emerald clover */}
      <circle cx="32" cy="19" r="9" fill="#16A36A" />
      <circle cx="45" cy="32" r="9" fill="#10B981" />
      <circle cx="32" cy="45" r="9" fill="#16A36A" />
      <circle cx="19" cy="32" r="9" fill="#10B981" />
      <circle cx="32" cy="32" r="5.5" fill="#A3E635" />
      {/* Orbiting node */}
      <circle cx="53" cy="21" r="3.2" fill="#A3E635" />
    </svg>
  )
}
