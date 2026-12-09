import { useEffect, useState } from 'react'
import { Menu, X, Download, LogIn, LogOut, BookOpen } from 'lucide-react'
import type { AuthUser } from '@/components/AuthModal'
import CloverLogo from './CloverLogo'

interface LandingNavbarProps {
  currentPath: string
  onNavigate: (path: string) => void
  onOpenAuth: () => void
  authUser: AuthUser | null
  onSignOut: () => void
}

const NAV_LINKS = [
  { label: 'Features', path: '/features' },
  { label: 'AI Companions', path: '/companions' },
  { label: 'Docs', path: '/docs' },
  { label: 'Security', path: '/security' },
  { label: 'Download', path: '/download' },
]

export default function LandingNavbar({
  currentPath,
  onNavigate,
  onOpenAuth,
  authUser,
  onSignOut,
}: LandingNavbarProps) {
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

  const go = (path: string) => {
    setMobileOpen(false)
    onNavigate(path)
  }

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-500 ease-out ${
        scrolled
          ? 'bg-white/95 backdrop-blur-xl border-b border-[#E8DDD0] shadow-[0_6px_28px_-12px_rgba(120,90,56,0.15)]'
          : 'bg-white/80 backdrop-blur-md border-b border-[#E8DDD0]/60'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Logo + Wordmark */}
        <button
          type="button"
          onClick={() => go('/')}
          className="flex items-center gap-2.5 shrink-0 group cursor-pointer"
        >
          <CloverLogo size={32} />
          <span className="text-lg font-bold tracking-wider text-[#1F1A14] group-hover:text-[#9C7448] transition-colors duration-300">
            CLOVER
          </span>
        </button>

        {/* Center: Desktop Multi-Page Navigation */}
        <div className="hidden md:flex items-center gap-2">
          {NAV_LINKS.map((link) => {
            const active = currentPath === link.path
            const isDocs = link.path === '/docs'
            return (
              <button
                key={link.path}
                type="button"
                onClick={() => go(link.path)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-300 cursor-pointer ${
                  active
                    ? 'bg-[#FAF5EC] text-[#7A5934] border border-[#C49B6C]'
                    : 'text-[#5E5448] hover:text-[#1F1A14] hover:bg-[#FAF5EC]/70 border border-transparent'
                }`}
              >
                {isDocs && <BookOpen size={14} className="text-[#9C7448]" />}
                {link.label}
              </button>
            )
          })}
        </div>

        {/* Right: Sign In / User + Download */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {authUser ? (
            <div className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-xl bg-[#FAF5EC] border border-[#E3D4BF] text-sm">
              <span className="font-medium text-[#1F1A14] max-w-[140px] truncate">
                {authUser.name || authUser.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                className="p-1 rounded-lg text-[#5E5448] hover:text-[#1F1A14] hover:bg-white transition-colors cursor-pointer"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-[#5E5448] hover:text-[#1F1A14] hover:bg-[#FAF5EC] transition-all duration-300 cursor-pointer"
            >
              <LogIn size={15} />
              Sign In
            </button>
          )}
          <button
            type="button"
            onClick={() => go('/download')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#9C7448] hover:bg-[#856038] text-white shadow-sm shadow-[#9C7448]/25 transition-all duration-300 cursor-pointer"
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
          className="md:hidden p-2 rounded-xl text-[#1F1A14] hover:bg-[#FAF5EC] border border-[#E8DDD0] transition-colors"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#FAF5EC] border-b border-[#E8DDD0] px-4 py-4 space-y-2 transition-all duration-300">
          <button
            type="button"
            onClick={() => go('/')}
            className={`block w-full text-left px-3 py-2 rounded-xl text-sm font-medium ${
              currentPath === '/' ? 'bg-white text-[#7A5934] border border-[#C49B6C]' : 'text-[#5E5448] hover:bg-white'
            }`}
          >
            Home
          </button>
          {NAV_LINKS.map((link) => (
            <button
              key={link.path}
              type="button"
              onClick={() => go(link.path)}
              className={`block w-full text-left px-3 py-2 rounded-xl text-sm font-medium ${
                currentPath === link.path
                  ? 'bg-white text-[#7A5934] border border-[#C49B6C]'
                  : 'text-[#5E5448] hover:text-[#1F1A14] hover:bg-white'
              }`}
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 border-t border-[#E8DDD0] flex flex-col gap-2">
            {authUser ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  onSignOut()
                }}
                className="w-full px-3 py-2 rounded-xl text-sm font-medium text-[#1F1A14] bg-white border border-[#E8DDD0]"
              >
                Sign Out ({authUser.name || authUser.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  onOpenAuth()
                }}
                className="w-full px-3 py-2 rounded-xl text-sm font-medium text-[#1F1A14] bg-white border border-[#E8DDD0]"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => go('/download')}
              className="w-full px-3 py-2 rounded-xl text-sm font-semibold text-white bg-[#9C7448]"
            >
              Download CLOVER
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
