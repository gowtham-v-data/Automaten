import { X, Check, Layers, Bot, Workflow, Network, Database, Sparkles } from 'lucide-react'
import Reveal from './Reveal'

export default function LandingProductIntro() {
  const pillars = [
    { icon: Layers, title: 'Desktop Browsing', desc: 'Tabs, windows, bookmarks, history, profiles, passwords & unpacked extensions.' },
    { icon: Bot, title: 'AI Companions', desc: 'Custom instructions, persistent memory, attached files, and role skills.' },
    { icon: Workflow, title: 'Browser Automation', desc: 'Navigate, click, type, extract data, and pause for human approval.' },
    { icon: Network, title: 'Multi-Agent Runs', desc: 'Planner, Research, Browser, Data, Verification & Reporting agents.' },
    { icon: Database, title: 'RAG Knowledge Base', desc: 'Ingest PDFs, docs, and webpages with hybrid search & citations.' },
    { icon: Sparkles, title: 'Integrated Productivity', desc: 'Coding sandbox, voice control, routines, library, and MCP tools.' },
  ]

  return (
    <section
      id="features"
      className="py-24 bg-gradient-to-b from-white via-[#FAF5EC] to-white border-y border-[#E8DDD0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1A14]">
              More than a browser. Your intelligent workspace.
            </h2>
            <p className="mt-4 text-[#5E5448] text-base leading-relaxed">
              AUTOMATEN unifies real Chromium web browsing with autonomous AI execution — so research, coding,
              and repetitive workflows happen in one calm, focused place.
            </p>
          </div>
        </Reveal>

        {/* 6 Pillars */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pillars.map((p) => {
            const Icon = p.icon
            return (
              <Reveal key={p.title}>
                <div className="h-full p-6 rounded-2xl bg-white border border-[#E8DDD0] hover:border-[#C49B6C] hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-14px_rgba(156,116,72,0.2)] transition-all duration-500 ease-out">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF5EC] border border-[#E3D4BF] flex items-center justify-center text-[#9C7448] mb-4">
                    <Icon size={20} />
                  </div>
                  <h3 className="text-base font-semibold text-[#1F1A14]">{p.title}</h3>
                  <p className="mt-2 text-sm text-[#5E5448] leading-relaxed">{p.desc}</p>
                </div>
              </Reveal>
            )
          })}
        </div>

        {/* Traditional vs Agentic Comparison */}
        <Reveal className="mt-14">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 sm:p-7 rounded-2xl bg-[#FAF5EC]/80 border border-[#E8DDD0]">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#85796B] mb-4">
                Traditional Browsing
              </div>
              <ul className="space-y-3 text-sm text-[#5E5448]">
                {[
                  'Open 20+ tabs and manually copy-paste between sites',
                  'Repeat the same prompt and context to separate chatbots',
                  'No built-in memory across pages or coding sandbox',
                  'Manual clicking for every repetitive daily workflow',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <X size={16} className="text-rose-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#C49B6C] shadow-[0_16px_40px_-16px_rgba(156,116,72,0.22)]">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#9C7448] mb-4">
                Agentic Browsing with AUTOMATEN
              </div>
              <ul className="space-y-3 text-sm text-[#1F1A14]">
                {[
                  'Delegate multi-step web research & extraction to autonomous agents',
                  'Role-based AI companions remember your preferences & attached files',
                  'Auto-save studied pages into your RAG Knowledge Base with citations',
                  'Schedule daily, hourly, cron, or event-triggered background routines',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={16} className="text-[#9C7448] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
