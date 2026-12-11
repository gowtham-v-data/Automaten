import React, { useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import AuthModal from './components/AuthModal'
import LandingPage from './components/landing/LandingPage'
import './globals.css'
import { ensureOrbitWebBridge, isWebFallbackMode } from './lib/webOrbitFallback'

ensureOrbitWebBridge()

function isDesktopAuthPopup(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('desktopAuth') === '1'
}

function shouldShowApp(): boolean {
  if (!isWebFallbackMode()) return true
  const params = new URLSearchParams(window.location.search)
  return params.get('app') === '1'
}

function DesktopAuthBridge() {
  return (
    <div className="h-screen w-screen bg-[#F4F4F6] flex items-center justify-center">
      <AuthModal
        open={true}
        onClose={() => window.close()}
        onAuthenticated={(user, token) => {
          const payload = encodeURIComponent(JSON.stringify({ user, token }))
          window.location.hash = `#clover_auth=${payload}`
        }}
      />
    </div>
  )
}

function RootRouter() {
  const [showApp, setShowApp] = useState<boolean>(shouldShowApp)
  const [desktopAuth] = useState<boolean>(isDesktopAuthPopup)

  useEffect(() => {
    const onPopState = () => setShowApp(shouldShowApp())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const handleOpenWebApp = () => {
    const url = new URL(window.location.href)
    url.searchParams.set('app', '1')
    window.history.pushState({}, '', url.toString())
    setShowApp(true)
  }

  if (desktopAuth) return <DesktopAuthBridge />
  return showApp ? <App /> : <LandingPage onOpenWebApp={handleOpenWebApp} />
}

const root = ReactDOM.createRoot(document.getElementById('root')!)

root.render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>
)
