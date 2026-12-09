import { useEffect, useRef, useState } from 'react'
import AuthModal, { AuthUser } from '@/components/AuthModal'
import LandingNavbar from './LandingNavbar'
import LandingHero from './LandingHero'
import LandingProductIntro from './LandingProductIntro'
import LandingCompanions from './LandingCompanions'
import LandingAutomation from './LandingAutomation'
import LandingMultiAgent from './LandingMultiAgent'
import LandingRag from './LandingRag'
import LandingShowcase from './LandingShowcase'
import LandingSecurity from './LandingSecurity'
import LandingDownload from './LandingDownload'
import LandingFaq from './LandingFaq'
import LandingFooter from './LandingFooter'
import LandingDocsPage from './LandingDocsPage'

interface LandingPageProps {
  onOpenWebApp: () => void
}

const VALID_PATHS = new Set(['/', '/features', '/companions', '/docs', '/security', '/download'])

function getNormalizedPath(): string {
  const raw = window.location.pathname.replace(/\/+$/, '') || '/'
  return VALID_PATHS.has(raw) ? raw : '/'
}

function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem('AUTOMATEN_auth_user')
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

export default function LandingPage({ onOpenWebApp: _onOpenWebApp }: LandingPageProps) {
  const [authOpen, setAuthOpen] = useState(false)
  const [authUser, setAuthUser] = useState<AuthUser | null>(getStoredUser)
  const [currentPath, setCurrentPath] = useState<string>(getNormalizedPath)
  const scrollRef = useRef<HTMLDivElement>(null)

  const handleSignOut = () => {
    try {
      localStorage.removeItem('AUTOMATEN_auth_token')
      localStorage.removeItem('AUTOMATEN_auth_user')
    } catch {
      // ignore storage errors
    }
    setAuthUser(null)
  }

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(getNormalizedPath())
      scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const handleNavigate = (path: string) => {
    const target = VALID_PATHS.has(path) ? path : '/'
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target)
    }
    setCurrentPath(target)
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div
      ref={scrollRef}
      className="h-screen w-full overflow-y-auto overflow-x-hidden bg-white text-[#1F1A14] scroll-smooth select-text antialiased"
    >
      <LandingNavbar
        currentPath={currentPath}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthOpen(true)}
        authUser={authUser}
        onSignOut={handleSignOut}
      />

      <main>
        {currentPath === '/docs' && (
          <LandingDocsPage onNavigate={handleNavigate} />
        )}

        {currentPath === '/features' && (
          <>
            <LandingProductIntro />
            <LandingAutomation />
            <LandingMultiAgent />
            <LandingRag />
            <LandingShowcase />
          </>
        )}

        {currentPath === '/companions' && (
          <>
            <LandingCompanions />
            <LandingAutomation />
          </>
        )}

        {currentPath === '/security' && <LandingSecurity />}

        {currentPath === '/download' && (
          <>
            <LandingDownload />
            <LandingFaq />
          </>
        )}

        {currentPath === '/' && (
          <>
            <LandingHero />
            <LandingProductIntro />
            <LandingCompanions />
            <LandingAutomation />
            <LandingMultiAgent />
            <LandingRag />
            <LandingShowcase />
            <LandingSecurity />
            <LandingDownload />
            <LandingFaq />
          </>
        )}
      </main>

      <LandingFooter onNavigate={handleNavigate} />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        variant="sandal"
        onAuthenticated={(user, token) => {
          try {
            localStorage.setItem('AUTOMATEN_auth_token', token)
            localStorage.setItem('AUTOMATEN_auth_user', JSON.stringify(user))
          } catch {
            // ignore storage errors
          }
          setAuthUser(user)
          setAuthOpen(false)
        }}
      />
    </div>
  )
}
