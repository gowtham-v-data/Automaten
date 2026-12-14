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

const VALID_PATHS = new Set(['/', '/features', '/companions', '/docs', '/security', '/download', '/privacy'])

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

        {currentPath === '/privacy' && (
          <section className="py-24 sm:py-28 bg-white border-t border-[#E8DDD0]">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6 text-[#1F1A14]">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">AUTOMATEN Privacy Policy</h1>
              <p className="text-sm text-[#5E5448]">Last updated: December 2026</p>
              <div className="space-y-4 text-sm sm:text-base text-[#5E5448] leading-relaxed">
                <p>
                  AUTOMATEN is an open-source Agentic AI Desktop Browser. Your browsing history, bookmarks,
                  local RAG collections, and AI model API keys are stored locally on your device unless you
                  explicitly sign in or send prompts to a configured third-party AI provider (such as OpenAI,
                  Google Gemini, Anthropic Claude, Groq, or your local Ollama instance).
                </p>
                <p>
                  When you sign in with email/password or Google OAuth, only your basic account profile
                  (name, email, and authentication token) is stored to sync your workspace session. We do not
                  sell personal data or inject advertising trackers.
                </p>
                <p>
                  Consequential browser automation actions pause for your explicit approval before execution.
                  For questions or data deletion requests, contact{' '}
                  <a href="mailto:viji29783@gmail.com" className="text-[#9C7448] font-medium hover:underline">
                    viji29783@gmail.com
                  </a>
                  .
                </p>
              </div>
            </div>
          </section>
        )}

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
