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
        stroke="#C49B6C"
        strokeWidth="2.2"
        strokeOpacity="0.9"
      />
      {/* Four-leaf warm sandal clover */}
      <circle cx="32" cy="19" r="9" fill="#9C7448" />
      <circle cx="45" cy="32" r="9" fill="#B88E60" />
      <circle cx="32" cy="45" r="9" fill="#9C7448" />
      <circle cx="19" cy="32" r="9" fill="#B88E60" />
      <circle cx="32" cy="32" r="5.5" fill="#EFE4D3" />
      {/* Orbiting node */}
      <circle cx="53" cy="21" r="3.2" fill="#9C7448" />
    </svg>
  )
}
