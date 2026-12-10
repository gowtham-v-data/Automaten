export function AutomatenWordmark({
  height = 22,
  variant = 'sandal',
}: {
  height?: number
  variant?: 'sandal' | 'calm'
}) {
  const width = Math.round(height * 6.4)
  const primary = variant === 'calm' ? '#0F5132' : '#9C7448'
  const accent = variant === 'calm' ? '#B7D9C1' : '#5E6E64'

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 256 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="AUTOMATEN"
    >
      {/* A */}
      <path d="M2 36L13.5 4H18.5L30 36H24.2L16 11.8L7.8 36H2Z" fill={primary} />
      <polygon points="16,24 12.2,33.5 19.8,33.5" fill={accent} />
      {/* U */}
      <path d="M35 4H40.5V23.5C40.5 28.4 43.4 31 47.5 31C51.6 31 54.5 28.4 54.5 23.5V4H60V23.8C60 31.6 54.8 36.2 47.5 36.2C40.2 36.2 35 31.6 35 23.8V4Z" fill={primary} />
      {/* T */}
      <path d="M66 4H89V9.2H80.2V36H74.8V9.2H66V4Z" fill={primary} />
      {/* O */}
      <path d="M107.5 3.6C116.8 3.6 123.6 10.6 123.6 20C123.6 29.4 116.8 36.4 107.5 36.4C98.2 36.4 91.4 29.4 91.4 20C91.4 10.6 98.2 3.6 107.5 3.6ZM107.5 8.8C101.4 8.8 97 13.5 97 20C97 26.5 101.4 31.2 107.5 31.2C113.6 31.2 118 26.5 118 20C118 13.5 113.6 8.8 107.5 8.8Z" fill={primary} />
      {/* M */}
      <path d="M130 36V4H135.8L146.5 23.2L157.2 4H163V36H157.5V14.4L148.2 30.8H144.8L135.5 14.4V36H130Z" fill={primary} />
      {/* A */}
      <path d="M168 36L179.5 4H184.5L196 36H190.2L182 11.8L173.8 36H168Z" fill={primary} />
      <polygon points="182,24 178.2,33.5 185.8,33.5" fill={accent} />
      {/* T */}
      <path d="M196 4H219V9.2H210.2V36H204.8V9.2H196V4Z" fill={primary} />
      {/* E (three horizontal bars matching logo) */}
      <rect x="223" y="4" width="16" height="5.2" fill={primary} />
      <rect x="223" y="17.4" width="14" height="5.2" fill={primary} />
      <rect x="223" y="30.8" width="16" height="5.2" fill={primary} />
      {/* N */}
      <path d="M243 36V4H248.2L256 17.5V36H250.6V19.6L248.4 15.8V36H243Z" fill={primary} />
    </svg>
  )
}

export default function CloverLogo({
  size = 32,
  variant = 'sandal',
}: {
  size?: number
  variant?: 'sandal' | 'calm'
}) {
  const bg = variant === 'calm' ? '#FAF9F4' : '#FAF5EC'
  const border = variant === 'calm' ? '#D6D3C8' : '#C49B6C'
  const primary = variant === 'calm' ? '#0F5132' : '#9C7448'
  const accent = variant === 'calm' ? '#B7D9C1' : '#5E6E64'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="6" y="6" width="52" height="52" rx="14" fill={bg} stroke={border} strokeWidth="2.5" />
      <path d="M18 46L29.5 16H34.5L46 46H40.2L32 23.8L23.8 46H18Z" fill={primary} />
      <polygon points="32,33.5 27.6,43.5 36.4,43.5" fill={accent} />
    </svg>
  )
}
