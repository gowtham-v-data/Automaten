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
    <section id="features" className="py-20 bg-[#0B241B]/60 border-y border-[#254638]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#F0FDF4]">
              More than a browser. Your intelligent workspace.
            </h2>
            <p className="mt-4 text-[#A7C4B6] text-base">
              CLOVER unifies real Chromium web browsing with autonomous AI execution — so research, coding,
              and repetitive workflows happen in one place.
            </p>
          </div>
        </Reveal>

        {/* 6 Pillars */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pillars.map((p) => {
            const Icon = p.icon
            return (
              <Reveal key={p.title}>
                <div className="h-full p-6 rounded-2xl bg-[#102A21] border border-[#254638] hover:border-[#16A36A] transition-all">
                  <div className="w-10 h-10 rounded-xl bg-[#193B2E] border border-[#254638] flex items-center justify-center text-[#A3E635] mb-4">
                    <Icon size={20} />
                  </div>
                  <h3 className="text-base font-semibold text-[#F0FDF4]">{p.title}</h3>
                  <p className="mt-2 text-sm text-[#A7C4B6] leading-relaxed">{p.desc}</p>
                </div>
              </Reveal>
            )
          })}
        </div>

        {/* Traditional vs Agentic Comparison */}
        <Reveal className="mt-14">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-[#071B16] border border-[#254638]">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#A7C4B6] mb-4">
                Traditional Browsing
              </div>
              <ul className="space-y-3 text-sm text-[#A7C4B6]">
                {[
                  'Open 20+ tabs and manually copy-paste between sites',
                  'Repeat the same prompt and context to separate chatbots',
                  'No built-in memory across pages or coding sandbox',
                  'Manual clicking for every repetitive daily workflow',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <X size={16} className="text-rose-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 rounded-2xl bg-[#102A21] border border-[#16A36A]/60 shadow-lg shadow-[#16A36A]/10">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#A3E635] mb-4">
                Agentic Browsing with CLOVER
              </div>
              <ul className="space-y-3 text-sm text-[#F0FDF4]">
                {[
                  'Delegate multi-step web research & extraction to autonomous agents',
                  'Role-based AI companions remember your preferences & attached files',
                  'Auto-save studied pages into your RAG Knowledge Base with citations',
                  'Schedule daily, hourly, cron, or event-triggered background routines',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={16} className="text-[#A3E635] shrink-0 mt-0.5" />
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
