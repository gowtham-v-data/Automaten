import { useState } from 'react'
import {
  Download,
  ArrowRight,
  Lock,
  Plus,
  Bot,
  Sparkles,
  CheckCircle2,
  Loader2,
  Send,
  Globe,
  Clock,
  Library,
  Monitor,
} from 'lucide-react'
import { LANDING_CONFIG } from '@/config/landingConfig'

interface LandingHeroProps {
  onOpenWebApp: () => void
}

export default function LandingHero({ onOpenWebApp }: LandingHeroProps) {
  const [activeMockTab, setActiveMockTab] = useState<'research' | 'github'>('research')
  const windowsPlatform = LANDING_CONFIG.platforms.find((p) => p.id === 'windows')

  const scrollTo = (id: string) => {
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section
      id="top"
      className="relative pt-14 pb-24 sm:pt-20 sm:pb-28 overflow-hidden bg-gradient-to-b from-[#FAF5EC] via-white to-white"
    >
      {/* Warm subtle sandal glow */}
      <div
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 w-[920px] h-[480px] rounded-full opacity-55 blur-3xl"
        style={{ background: 'radial-gradient(circle, #EFE2CE 0%, transparent 70%)' }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Badge */}
        <div className="flex justify-center mb-6">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#FAF5EC] border border-[#E3D4BF] text-[#7A5934] shadow-sm">
            <Sparkles size={13} className="text-[#9C7448]" />
            Agentic Browser Workspace • {LANDING_CONFIG.version}
          </span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-center text-[#1F1A14] max-w-4xl mx-auto leading-[1.08]">
          Your Browser. Your AI.{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#9C7448] via-[#B88E60] to-[#7A5934]">
            Your Rules.
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-[#5E5448] text-center max-w-2xl mx-auto leading-relaxed">
          Meet CLOVER — the agentic browser that goes beyond searching. Browse the web, delegate complex tasks
          to AI companions, automate workflows, and get real work done from one calm, intelligent workspace.
        </p>

        {/* Primary & Secondary CTAs */}
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => scrollTo('#download')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-semibold bg-[#9C7448] hover:bg-[#856038] text-white shadow-lg shadow-[#9C7448]/25 transition-all duration-300 cursor-pointer"
          >
            <Download size={17} />
            Download CLOVER
          </button>
          <button
            type="button"
            onClick={() => scrollTo('#features')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold border border-[#E3D4BF] bg-white hover:bg-[#FAF5EC] text-[#1F1A14] transition-all duration-300 cursor-pointer"
          >
            Explore Features
            <ArrowRight size={16} />
          </button>
          <button
            type="button"
            onClick={onOpenWebApp}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-medium text-[#7A5934] hover:bg-[#FAF5EC] transition-all duration-300 cursor-pointer"
          >
            Try Web Workspace →
          </button>
        </div>

        {/* Platform Availability Indicators */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-[#5E5448]">
          {windowsPlatform?.available && (
            <span className="inline-flex items-center gap-1.5">
              <Monitor size={13} className="text-[#9C7448]" />
              Windows 10/11 (x64) Available • {windowsPlatform.version}
            </span>
          )}
          <span className="text-[#D6C5AF]">•</span>
          <span className="inline-flex items-center gap-1.5">
            macOS{' '}
            <span className="px-1.5 py-0.5 rounded bg-[#FAF5EC] border border-[#E3D4BF] text-[10px] text-[#7A5934]">
              Coming Soon
            </span>
          </span>
        </div>

        {/* Realistic Desktop Browser Application Mockup */}
        <div className="mt-14 rounded-2xl border border-[#E3D4BF] bg-white shadow-[0_24px_70px_-20px_rgba(122,89,52,0.22)] overflow-hidden transition-all duration-500">
          {/* Window Title Bar & Tabs */}
          <div className="px-4 pt-3 pb-0 bg-[#FAF5EC] border-b border-[#E8DDD0] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1.5 mr-3 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400/85" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#C49B6C]" />
              </div>

              <button
                type="button"
                onClick={() => setActiveMockTab('research')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-medium border-t border-x transition-all duration-300 cursor-pointer ${
                  activeMockTab === 'research'
                    ? 'bg-white border-[#E8DDD0] text-[#1F1A14]'
                    : 'bg-transparent border-transparent text-[#5E5448] hover:bg-[#F2E7D8]/60'
                }`}
              >
                <Globe size={12} className="text-[#9C7448]" />
                FastAPI Docs — Python
              </button>
              <button
                type="button"
                onClick={() => setActiveMockTab('github')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-medium border-t border-x transition-all duration-300 cursor-pointer ${
                  activeMockTab === 'github'
                    ? 'bg-white border-[#E8DDD0] text-[#1F1A14]'
                    : 'bg-transparent border-transparent text-[#5E5448] hover:bg-[#F2E7D8]/60'
                }`}
              >
                <Globe size={12} className="text-[#B88E60]" />
                github.com/gowtham-v-data/Clover
              </button>
              <span className="p-1.5 text-[#85796B]">
                <Plus size={13} />
              </span>
            </div>
            <span className="hidden sm:inline text-[11px] text-[#85796B] shrink-0">CLOVER Desktop</span>
          </div>

          {/* Address Bar + Toolbar */}
          <div className="px-4 py-2.5 bg-white border-b border-[#E8DDD0] flex items-center gap-3">
            <div className="flex-1 flex items-center gap-2 h-8 px-3 rounded-full bg-[#FAF5EC] border border-[#E8DDD0] text-xs text-[#5E5448]">
              <Lock size={12} className="text-[#9C7448]" />
              <span className="truncate text-[#1F1A14]">
                {activeMockTab === 'research'
                  ? 'https://fastapi.tiangolo.com/tutorial/'
                  : 'https://github.com/gowtham-v-data/Clover'}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              <span className="px-2.5 py-1 rounded-full bg-[#9C7448] text-white text-xs font-medium inline-flex items-center gap-1">
                <Sparkles size={12} /> AI
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#FAF5EC] border border-[#E8DDD0] text-[#5E5448] text-xs inline-flex items-center gap-1">
                <Bot size={12} /> Companions
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#FAF5EC] border border-[#E8DDD0] text-[#5E5448] text-xs inline-flex items-center gap-1">
                <Clock size={12} /> Routines
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#FAF5EC] border border-[#E8DDD0] text-[#5E5448] text-xs inline-flex items-center gap-1">
                <Library size={12} /> Library
              </span>
            </div>
          </div>

          {/* Browser Split View: Webpage + AI Companion Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
            {/* Left: Website Content Preview */}
            <div className="lg:col-span-7 p-6 bg-white border-b lg:border-b-0 lg:border-r border-[#E8DDD0] flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#FAF5EC] border border-[#E3D4BF] text-[11px] font-medium text-[#7A5934]">
                  Live Webpage Context Indexed
                </div>
                <h3 className="text-xl font-bold text-[#1F1A14]">
                  {activeMockTab === 'research'
                    ? 'FastAPI — Modern Python Web Framework'
                    : 'Clover — Agentic Browser & Workspace'}
                </h3>
                <p className="text-sm text-[#5E5448] leading-relaxed">
                  {activeMockTab === 'research'
                    ? 'FastAPI is a modern, fast web framework for building APIs with Python based on standard Python type hints. CLOVER can summarize this page into your Knowledge Base or extract runnable examples into the Coding Sandbox.'
                    : 'Open-source Electron + FastAPI + React workspace combining real Chromium browsing, custom AI companions, LangGraph orchestration, MCP tool routing, and automated routines.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0]">
                    <div className="text-xs font-semibold text-[#1F1A14]">1-Click Page Summary</div>
                    <div className="text-xs text-[#5E5448] mt-1">Auto-saved to Learning History KB</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0]">
                    <div className="text-xs font-semibold text-[#1F1A14]">DOM Element Tagging</div>
                    <div className="text-xs text-[#5E5448] mt-1">Up to 50 interactive controls mapped</div>
                  </div>
                </div>
              </div>

              {/* Agent Activity Strip */}
              <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E3D4BF] flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[#5E5448]">
                  <Loader2 size={14} className="animate-spin text-[#9C7448]" />
                  <span>
                    <strong className="text-[#1F1A14]">Agent Activity:</strong> Extracting API patterns &amp; checking GitHub MCP...
                  </span>
                </div>
                <span className="text-[#9C7448] font-semibold shrink-0">Step 3/4</span>
              </div>
            </div>

            {/* Right: AI Companion & Task Sidebar */}
            <div className="lg:col-span-5 p-5 bg-[#FAF5EC]/75 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#E8DDD0] pb-2.5">
                  <div className="flex items-center gap-2">
                    <Bot size={16} className="text-[#9C7448]" />
                    <span className="text-xs font-semibold text-[#1F1A14]">Research Companion</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A5934]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9C7448]" /> Online
                  </span>
                </div>

                {/* Task Progress */}
                <div className="p-3 rounded-xl bg-white border border-[#E8DDD0] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#1F1A14]">Autonomous Task Progress</span>
                    <span className="text-[#9C7448] font-semibold">75%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#F2E7D8] overflow-hidden">
                    <div className="h-full w-3/4 bg-gradient-to-r from-[#9C7448] to-[#C49B6C] rounded-full" />
                  </div>
                  <div className="space-y-1 text-[11px] text-[#5E5448]">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[#9C7448]" /> Opened documentation &amp; parsed structure
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[#9C7448]" /> Saved summary to Knowledge Base
                    </div>
                  </div>
                </div>

                {/* AI Chat Interface */}
                <div className="space-y-2 text-xs">
                  <div className="ml-8 p-2.5 rounded-xl bg-[#9C7448] text-white">
                    Summarize this page and save a Python example to my sandbox.
                  </div>
                  <div className="mr-4 p-2.5 rounded-xl bg-white border border-[#E8DDD0] text-[#5E5448]">
                    <span className="text-[#1F1A14] font-medium">Done!</span> Saved notes to{' '}
                    <span className="text-[#7A5934] font-medium">Learning History</span> and loaded{' '}
                    <code className="text-[#9C7448]">main.py</code> in your Coding Sandbox.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#E8DDD0] text-xs text-[#85796B]">
                <span className="flex-1 truncate">Ask CLOVER or delegate a web task...</span>
                <span className="p-1.5 rounded-lg bg-[#9C7448] text-white">
                  <Send size={12} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
