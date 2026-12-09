import React, { useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import LandingPage from './components/landing/LandingPage'
import './globals.css'
import { ensureOrbitWebBridge, isWebFallbackMode } from './lib/webOrbitFallback'

ensureOrbitWebBridge()

function shouldShowApp(): boolean {
  if (!isWebFallbackMode()) return true
  const params = new URLSearchParams(window.location.search)
  return params.get('app') === '1' || params.get('desktopAuth') === '1'
}

function RootRouter() {
  const [showApp, setShowApp] = useState<boolean>(shouldShowApp)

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

  return showApp ? <App /> : <LandingPage onOpenWebApp={handleOpenWebApp} />
}

const root = ReactDOM.createRoot(document.getElementById('root')!)

root.render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>
)
