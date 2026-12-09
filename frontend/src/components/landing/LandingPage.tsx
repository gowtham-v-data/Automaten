import { useEffect, useRef, useState } from 'react'
import AuthModal from '@/components/AuthModal'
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

export default function LandingPage({ onOpenWebApp }: LandingPageProps) {
  const [authOpen, setAuthOpen] = useState(false)
  const [currentPath, setCurrentPath] = useState<string>(getNormalizedPath)
  const scrollRef = useRef<HTMLDivElement>(null)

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
        onOpenWebApp={onOpenWebApp}
      />

      <main>
        {currentPath === '/docs' && (
          <LandingDocsPage onNavigate={handleNavigate} onOpenWebApp={onOpenWebApp} />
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
            <LandingDownload onOpenWebApp={onOpenWebApp} />
            <LandingFaq />
          </>
        )}

        {currentPath === '/' && (
          <>
            <LandingHero onOpenWebApp={onOpenWebApp} />
            <LandingProductIntro />
            <LandingCompanions />
            <LandingAutomation />
            <LandingMultiAgent />
            <LandingRag />
            <LandingShowcase />
            <LandingSecurity />
            <LandingDownload onOpenWebApp={onOpenWebApp} />
            <LandingFaq />
          </>
        )}
      </main>

      <LandingFooter onNavigate={handleNavigate} onOpenWebApp={onOpenWebApp} />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={() => {
          setAuthOpen(false)
          onOpenWebApp()
        }}
      />
    </div>
  )
}
