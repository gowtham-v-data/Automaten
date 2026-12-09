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
    <section id="top" className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 overflow-hidden">
      {/* Subtle radial glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #16A36A 0%, transparent 70%)' }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Badge */}
        <div className="flex justify-center mb-6">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#102A21] border border-[#254638] text-[#A3E635]">
            <Sparkles size={13} />
            Agentic Browser Workspace • {LANDING_CONFIG.version}
          </span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-center text-[#F0FDF4] max-w-4xl mx-auto leading-[1.08]">
          Your Browser. Your AI.{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#16A36A] to-[#A3E635]">
            Your Rules.
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-[#A7C4B6] text-center max-w-2xl mx-auto leading-relaxed">
          Meet CLOVER — the agentic browser that goes beyond searching. Browse the web, delegate complex tasks
          to AI companions, automate workflows, and get real work done from one intelligent workspace.
        </p>

        {/* Primary & Secondary CTAs */}
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => scrollTo('#download')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-semibold bg-[#16A36A] hover:bg-[#158f5e] text-[#F0FDF4] shadow-lg shadow-[#16A36A]/30 transition-all"
          >
            <Download size={17} />
            Download CLOVER
          </button>
          <button
            type="button"
            onClick={() => scrollTo('#features')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold border border-[#254638] bg-[#102A21] hover:bg-[#193B2E] text-[#F0FDF4] transition-all"
          >
            Explore Features
            <ArrowRight size={16} />
          </button>
          <button
            type="button"
            onClick={onOpenWebApp}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-medium text-[#A3E635] hover:bg-[#102A21] transition-all"
          >
            Try Web Workspace →
          </button>
        </div>

        {/* Platform Availability Indicators (honest: Windows available, macOS Coming Soon) */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-[#A7C4B6]">
          {windowsPlatform?.available && (
            <span className="inline-flex items-center gap-1.5">
              <Monitor size={13} className="text-[#16A36A]" />
              Windows 10/11 (x64) Available • {windowsPlatform.version}
            </span>
          )}
          <span className="text-[#254638]">•</span>
          <span className="inline-flex items-center gap-1.5">
            macOS <span className="px-1.5 py-0.5 rounded bg-[#102A21] border border-[#254638] text-[10px]">Coming Soon</span>
          </span>
        </div>

        {/* Realistic Desktop Browser Application Mockup */}
        <div className="mt-14 rounded-2xl border border-[#254638] bg-[#0B241B] shadow-2xl shadow-black/50 overflow-hidden">
          {/* Window Title Bar & Tabs */}
          <div className="px-4 pt-3 pb-0 bg-[#071B16] border-b border-[#254638] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1.5 mr-3 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              </div>

              <button
                type="button"
                onClick={() => setActiveMockTab('research')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-medium border-t border-x transition-colors ${
                  activeMockTab === 'research'
                    ? 'bg-[#0B241B] border-[#254638] text-[#F0FDF4]'
                    : 'bg-transparent border-transparent text-[#A7C4B6] hover:bg-[#102A21]'
                }`}
              >
                <Globe size={12} className="text-[#16A36A]" />
                FastAPI Docs — Python
              </button>
              <button
                type="button"
                onClick={() => setActiveMockTab('github')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-medium border-t border-x transition-colors ${
                  activeMockTab === 'github'
                    ? 'bg-[#0B241B] border-[#254638] text-[#F0FDF4]'
                    : 'bg-transparent border-transparent text-[#A7C4B6] hover:bg-[#102A21]'
                }`}
              >
                <Globe size={12} className="text-[#A3E635]" />
                github.com/gowtham-v-data/Clover
              </button>
              <span className="p-1.5 text-[#A7C4B6]">
                <Plus size={13} />
              </span>
            </div>
            <span className="hidden sm:inline text-[11px] text-[#A7C4B6] shrink-0">CLOVER Desktop</span>
          </div>

          {/* Address Bar + Toolbar */}
          <div className="px-4 py-2.5 bg-[#0B241B] border-b border-[#254638] flex items-center gap-3">
            <div className="flex-1 flex items-center gap-2 h-8 px-3 rounded-full bg-[#071B16] border border-[#254638] text-xs text-[#A7C4B6]">
              <Lock size={12} className="text-[#16A36A]" />
              <span className="truncate text-[#F0FDF4]">
                {activeMockTab === 'research'
                  ? 'https://fastapi.tiangolo.com/tutorial/'
                  : 'https://github.com/gowtham-v-data/Clover'}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5">
              <span className="px-2.5 py-1 rounded-full bg-[#16A36A] text-[#F0FDF4] text-xs font-medium inline-flex items-center gap-1">
                <Sparkles size={12} /> AI
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#102A21] border border-[#254638] text-[#A7C4B6] text-xs inline-flex items-center gap-1">
                <Bot size={12} /> Companions
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#102A21] border border-[#254638] text-[#A7C4B6] text-xs inline-flex items-center gap-1">
                <Clock size={12} /> Routines
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#102A21] border border-[#254638] text-[#A7C4B6] text-xs inline-flex items-center gap-1">
                <Library size={12} /> Library
              </span>
            </div>
          </div>

          {/* Browser Split View: Webpage + AI Companion Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
            {/* Left: Website Content Preview */}
            <div className="lg:col-span-7 p-6 bg-[#071B16]/70 border-b lg:border-b-0 lg:border-r border-[#254638] flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#102A21] border border-[#254638] text-[11px] text-[#A3E635]">
                  Live Webpage Context Indexed
                </div>
                <h3 className="text-xl font-bold text-[#F0FDF4]">
                  {activeMockTab === 'research'
                    ? 'FastAPI — Modern Python Web Framework'
                    : 'Clover — Agentic Browser & Workspace'}
                </h3>
                <p className="text-sm text-[#A7C4B6] leading-relaxed">
                  {activeMockTab === 'research'
                    ? 'FastAPI is a modern, fast web framework for building APIs with Python based on standard Python type hints. CLOVER can summarize this page into your Knowledge Base or extract runnable examples into the Coding Sandbox.'
                    : 'Open-source Electron + FastAPI + React workspace combining real Chromium browsing, custom AI companions, LangGraph orchestration, MCP tool routing, and automated routines.'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-[#102A21] border border-[#254638]">
                    <div className="text-xs font-semibold text-[#F0FDF4]">1-Click Page Summary</div>
                    <div className="text-xs text-[#A7C4B6] mt-1">Auto-saved to Learning History KB</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#102A21] border border-[#254638]">
                    <div className="text-xs font-semibold text-[#F0FDF4]">DOM Element Tagging</div>
                    <div className="text-xs text-[#A7C4B6] mt-1">Up to 50 interactive controls mapped</div>
                  </div>
                </div>
              </div>

              {/* Agent Activity Strip */}
              <div className="p-3 rounded-xl bg-[#102A21] border border-[#254638] flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[#A7C4B6]">
                  <Loader2 size={14} className="animate-spin text-[#A3E635]" />
                  <span>
                    <strong className="text-[#F0FDF4]">Agent Activity:</strong> Extracting API patterns &amp; checking GitHub MCP...
                  </span>
                </div>
                <span className="text-[#A3E635] font-medium shrink-0">Step 3/4</span>
              </div>
            </div>

            {/* Right: AI Companion & Task Sidebar */}
            <div className="lg:col-span-5 p-5 bg-[#0B241B] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#254638] pb-2.5">
                  <div className="flex items-center gap-2">
                    <Bot size={16} className="text-[#A3E635]" />
                    <span className="text-xs font-semibold text-[#F0FDF4]">Research Companion</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#16A36A]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A36A]" /> Online
                  </span>
                </div>

                {/* Task Progress */}
                <div className="p-3 rounded-xl bg-[#102A21] border border-[#254638] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#F0FDF4]">Autonomous Task Progress</span>
                    <span className="text-[#A3E635]">75%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#071B16] overflow-hidden">
                    <div className="h-full w-3/4 bg-gradient-to-r from-[#16A36A] to-[#A3E635] rounded-full" />
                  </div>
                  <div className="space-y-1 text-[11px] text-[#A7C4B6]">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[#16A36A]" /> Opened documentation &amp; parsed structure
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-[#16A36A]" /> Saved summary to Knowledge Base
                    </div>
                  </div>
                </div>

                {/* AI Chat Interface */}
                <div className="space-y-2 text-xs">
                  <div className="ml-8 p-2.5 rounded-xl bg-[#193B2E] border border-[#254638] text-[#F0FDF4]">
                    Summarize this page and save a Python example to my sandbox.
                  </div>
                  <div className="mr-4 p-2.5 rounded-xl bg-[#102A21] border border-[#254638] text-[#A7C4B6]">
                    <span className="text-[#F0FDF4] font-medium">Done!</span> Saved notes to{' '}
                    <code className="text-[#A3E635]">Learning History</code> and created{' '}
                    <code className="text-[#A3E635]">main.py</code> in your Coding Sandbox.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#071B16] border border-[#254638] text-xs text-[#A7C4B6]">
                <span className="flex-1 truncate">Ask CLOVER about this page or run a task...</span>
                <span className="p-1.5 rounded-lg bg-[#16A36A] text-[#F0FDF4]">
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
