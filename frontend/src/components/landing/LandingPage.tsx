import { useState } from 'react'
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

interface LandingPageProps {
  onOpenWebApp: () => void
}

export default function LandingPage({ onOpenWebApp }: LandingPageProps) {
  const [authOpen, setAuthOpen] = useState(false)

  return (
    <div className="h-screen w-full overflow-y-auto overflow-x-hidden bg-[#071B16] text-[#F0FDF4] scroll-smooth select-text antialiased">
      <LandingNavbar
        onOpenAuth={() => setAuthOpen(true)}
        onOpenWebApp={onOpenWebApp}
      />

      <main>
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
      </main>

      <LandingFooter onOpenWebApp={onOpenWebApp} />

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
