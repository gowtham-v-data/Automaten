import { useEffect, useState } from 'react'
import { Menu, X, Download, LogIn } from 'lucide-react'
import CloverLogo from './CloverLogo'

interface LandingNavbarProps {
  onOpenAuth: () => void
  onOpenWebApp: () => void
}

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'AI Companions', href: '#companions' },
  { label: 'Use Cases', href: '#automation' },
  { label: 'Security', href: '#security' },
  { label: 'FAQ', href: '#faq' },
]

export default function LandingNavbar({ onOpenAuth, onOpenWebApp }: LandingNavbarProps) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = (e: Event) => {
      const target = e.target as HTMLElement | null
      const scrollTop = target && typeof target.scrollTop === 'number' ? target.scrollTop : window.scrollY
      setScrolled(scrollTop > 24 || window.scrollY > 24)
    }
    document.addEventListener('scroll', onScroll, { passive: true, capture: true })
    return () => document.removeEventListener('scroll', onScroll, { capture: true })
  }, [])

  const scrollTo = (href: string) => {
    setMobileOpen(false)
    const el = document.querySelector(href)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#071B16]/90 backdrop-blur-xl border-b border-[#254638] shadow-lg shadow-black/20'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Logo + Wordmark */}
        <a href="#top" className="flex items-center gap-2.5 shrink-0 group">
          <CloverLogo size={32} />
          <span className="text-lg font-bold tracking-wider text-[#F0FDF4] group-hover:text-[#A3E635] transition-colors">
            CLOVER
          </span>
        </a>

        {/* Center: Desktop Navigation */}
        <div className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <button
              key={link.href}
              type="button"
              onClick={() => scrollTo(link.href)}
              className="text-sm font-medium text-[#A7C4B6] hover:text-[#F0FDF4] transition-colors"
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Right: Sign In + Web App + Download */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-[#A7C4B6] hover:text-[#F0FDF4] hover:bg-[#102A21] transition-colors"
          >
            <LogIn size={15} />
            Sign In
          </button>
          <button
            type="button"
            onClick={onOpenWebApp}
            className="px-3.5 py-2 rounded-lg text-sm font-medium border border-[#254638] bg-[#102A21] hover:bg-[#193B2E] text-[#F0FDF4] transition-colors"
          >
            Open Web App
          </button>
          <button
            type="button"
            onClick={() => scrollTo('#download')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#16A36A] hover:bg-[#158f5e] text-[#F0FDF4] shadow-md shadow-[#16A36A]/25 transition-all"
          >
            <Download size={15} />
            Download CLOVER
          </button>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-lg text-[#F0FDF4] hover:bg-[#102A21] border border-[#254638]"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0B241B] border-b border-[#254638] px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <button
              key={link.href}
              type="button"
              onClick={() => scrollTo(link.href)}
              className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#A7C4B6] hover:text-[#F0FDF4] hover:bg-[#102A21]"
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 border-t border-[#254638] flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onOpenAuth()
              }}
              className="w-full py-2.5 rounded-lg text-sm font-medium border border-[#254638] bg-[#102A21] text-[#F0FDF4]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onOpenWebApp()
              }}
              className="w-full py-2.5 rounded-lg text-sm font-medium border border-[#254638] bg-[#193B2E] text-[#F0FDF4]"
            >
              Open Web App
            </button>
            <button
              type="button"
              onClick={() => scrollTo('#download')}
              className="w-full py-2.5 rounded-lg text-sm font-semibold bg-[#16A36A] text-[#F0FDF4]"
            >
              Download CLOVER
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
