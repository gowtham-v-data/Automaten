import { useState } from 'react'
import {
  Download,
  CheckCircle2,
  Clock,
  Monitor,
  Apple,
  ArrowUpRight,
  Sparkles,
  BellRing,
} from 'lucide-react'
import { LANDING_CONFIG, PlatformDownload } from '@/config/landingConfig'
import Reveal from './Reveal'

interface LandingDownloadProps {
  onOpenWebApp: () => void
}

export default function LandingDownload({ onOpenWebApp }: LandingDownloadProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [downloadedId, setDownloadedId] = useState<string | null>(null)
  const [waitlistEmail, setWaitlistEmail] = useState('')
  const [waitlistJoined, setWaitlistJoined] = useState(false)
  const [waitlistError, setWaitlistError] = useState('')

  const handleDownload = (platform: PlatformDownload) => {
    if (!platform.available || !platform.downloadUrl) return
    setDownloadingId(platform.id)
    setDownloadedId(null)

    const link = document.createElement('a')
    link.href = platform.downloadUrl
    if (platform.fileName) link.download = platform.fileName
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    window.setTimeout(() => {
      setDownloadingId(null)
      setDownloadedId(platform.id)
    }, 1000)
  }

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = waitlistEmail.trim()
    if (!trimmed || !trimmed.includes('@') || !trimmed.includes('.')) {
      setWaitlistError('Please enter a valid email address.')
      return
    }
    setWaitlistError('')
    try {
      const existing = JSON.parse(localStorage.getItem('clover_macos_waitlist') || '[]')
      if (Array.isArray(existing) && !existing.includes(trimmed)) {
        localStorage.setItem('clover_macos_waitlist', JSON.stringify([...existing, trimmed]))
      }
    } catch {
      // ignore storage errors
    }
    setWaitlistJoined(true)
    setWaitlistEmail('')
  }

  return (
    <section id="download" className="relative py-24 sm:py-32 border-t border-[#E8DDD0] bg-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(214,184,146,0.22),transparent_70%)]"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF5EC] border border-[#E3D4BF] text-xs font-medium text-[#7A5934]">
              <Sparkles className="w-3.5 h-3.5 text-[#9C7448]" />
              Get Started with CLOVER
            </span>
            <h2 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight text-[#1F1A14]">
              Ready to browse beyond limits?
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#5E5448] leading-relaxed">
              Get CLOVER and experience a smarter way to work on the web. Download the desktop installer or launch the web workspace right in your browser.
            </p>
          </div>
        </Reveal>

        <div className="mt-14 grid md:grid-cols-2 gap-8">
          {LANDING_CONFIG.platforms.map((platform) => {
            const isWin = platform.id === 'windows'
            const Icon = isWin ? Monitor : Apple
            const isDownloading = downloadingId === platform.id
            const isDone = downloadedId === platform.id

            return (
              <Reveal key={platform.id}>
                <div
                  className={`h-full rounded-3xl p-7 sm:p-8 border transition-all duration-500 flex flex-col justify-between ${
                    platform.available
                      ? 'bg-gradient-to-b from-white to-[#FAF5EC] border-[#C49B6C] shadow-[0_20px_50px_-20px_rgba(156,116,72,0.28)]'
                      : 'bg-[#FAF5EC]/70 border-[#E8DDD0]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div
                          className={`p-3 rounded-2xl border flex items-center justify-center ${
                            platform.available
                              ? 'bg-[#FAF5EC] border-[#C49B6C] text-[#9C7448]'
                              : 'bg-white border-[#E8DDD0] text-[#85796B]'
                          }`}
                        >
                          <Icon className="w-7 h-7" />
                        </div>
                        <div>
                          <h3 className="text-2xl font-bold text-[#1F1A14]">{platform.name}</h3>
                          <p className="text-sm text-[#5E5448] mt-0.5">
                            Version: <span className="text-[#1F1A14] font-medium">{platform.version}</span>
                          </p>
                        </div>
                      </div>

                      {platform.available ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF5EC] text-[#7A5934] border border-[#C49B6C]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#9C7448]" />
                          Available Now
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white text-[#5E5448] border border-[#E8DDD0]">
                          <Clock className="w-3.5 h-3.5" />
                          Coming Soon
                        </span>
                      )}
                    </div>

                    <div className="mt-6 rounded-2xl bg-white border border-[#E8DDD0] p-4 space-y-2 text-xs sm:text-sm text-[#5E5448]">
                      <div>
                        <span className="text-[#1F1A14] font-medium">System requirements: </span>
                        {platform.requirements}
                      </div>
                      {platform.fileName && (
                        <div>
                          <span className="text-[#1F1A14] font-medium">Installer: </span>
                          <code className="text-[#9C7448] font-semibold">{platform.fileName}</code>
                        </div>
                      )}
                      {platform.note && <p className="text-xs text-[#85796B] pt-1">{platform.note}</p>}
                    </div>
                  </div>

                  <div className="mt-7">
                    {platform.available ? (
                      <div className="space-y-3">
                        <button
                          type="button"
                          onClick={() => handleDownload(platform)}
                          className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#9C7448] hover:bg-[#856038] text-white font-bold text-base shadow-lg shadow-[#9C7448]/25 transition-all duration-300 cursor-pointer"
                        >
                          <Download className={`w-5 h-5 ${isDownloading ? 'animate-bounce' : ''}`} />
                          {isDownloading
                            ? `Starting ${platform.fileName || 'download'}...`
                            : `Download CLOVER for ${platform.name}`}
                        </button>

                        {isDone && (
                          <div className="rounded-xl bg-[#FAF5EC] border border-[#C49B6C] px-4 py-2.5 text-xs text-[#1F1A14] flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-[#9C7448] shrink-0" />
                              Downloading <strong className="text-[#7A5934]">{platform.fileName}</strong> from GitHub Releases.
                            </span>
                            <a
                              href={platform.downloadUrl}
                              download={platform.fileName}
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#9C7448] font-semibold hover:underline shrink-0"
                            >
                              Direct Link <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {waitlistJoined ? (
                          <div className="rounded-xl bg-white border border-[#C49B6C] px-4 py-3 text-sm text-[#1F1A14] flex items-center gap-2.5">
                            <CheckCircle2 className="w-5 h-5 text-[#9C7448] shrink-0" />
                            <span>You&apos;re on the macOS waitlist! We&apos;ll save your request locally and notify you when macOS builds ship.</span>
                          </div>
                        ) : (
                          <form onSubmit={handleWaitlistSubmit} className="space-y-2.5">
                            <label htmlFor="macos-waitlist-email" className="block text-xs font-medium text-[#5E5448]">
                              Join the macOS release waitlist
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <input
                                id="macos-waitlist-email"
                                type="email"
                                value={waitlistEmail}
                                onChange={(e) => setWaitlistEmail(e.target.value)}
                                placeholder="you@company.com"
                                className="flex-1 px-4 py-3 rounded-xl bg-white border border-[#E3D4BF] text-sm text-[#1F1A14] placeholder-[#85796B] focus:outline-none focus:border-[#9C7448]"
                              />
                              <button
                                type="submit"
                                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#EFE4D3] hover:bg-[#E3D4BF] border border-[#D6C5AF] text-sm font-semibold text-[#1F1A14] transition-colors cursor-pointer"
                              >
                                <BellRing className="w-4 h-4 text-[#9C7448]" />
                                Notify Me
                              </button>
                            </div>
                            {waitlistError && (
                              <p className="text-xs text-rose-600">{waitlistError}</p>
                            )}
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>

        <Reveal>
          <div className="mt-10 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="text-base font-semibold text-[#1F1A14]">
                Want to explore CLOVER right now without installing?
              </h4>
              <p className="text-sm text-[#5E5448] mt-0.5">
                Open the live CLOVER Web Workspace to test AI companions, RAG knowledge bases, coding sandbox, and MCP tools.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenWebApp}
              className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F2E7D8] border border-[#E3D4BF] text-sm font-semibold text-[#1F1A14] transition-colors cursor-pointer"
            >
              Launch Web Workspace
              <ArrowUpRight className="w-4 h-4 text-[#9C7448]" />
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
