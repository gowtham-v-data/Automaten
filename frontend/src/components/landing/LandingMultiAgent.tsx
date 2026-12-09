import { Compass, Search, Globe, BarChart3, ShieldCheck, FileText, ArrowRight } from 'lucide-react'
import Reveal from './Reveal'

const AGENTS = [
  { icon: Compass, name: 'Planner Agent', role: 'Decomposes goals into a dependency DAG' },
  { icon: Search, name: 'Research Agent', role: 'Gathers facts & official documentation' },
  { icon: Globe, name: 'Browser Agent', role: 'Inspects live webpage DOM & URLs' },
  { icon: BarChart3, name: 'Data Analysis Agent', role: 'Structures metrics & comparisons' },
  { icon: ShieldCheck, name: 'Verification Agent', role: 'Cross-checks claims & citations' },
  { icon: FileText, name: 'Reporting Agent', role: 'Compiles polished Markdown reports' },
]

export default function LandingMultiAgent() {
  return (
    <section className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#F0FDF4]">
              One goal. Multiple intelligent agents.
            </h2>
            <p className="mt-4 text-[#A7C4B6] text-base">
              CLOVER’s LangGraph orchestrator splits complex goals across specialized agents that execute
              concurrently, exchange A2A messages, and spawn background subtasks.
            </p>
          </div>
        </Reveal>

        {/* Visual Collaboration Diagram */}
        <Reveal className="mt-12">
          <div className="p-6 sm:p-8 rounded-2xl bg-[#0B241B] border border-[#254638] space-y-6">
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              <span className="px-3.5 py-2 rounded-xl bg-[#193B2E] border border-[#16A36A] text-[#F0FDF4] font-semibold">
                1. Goal Input
              </span>
              <ArrowRight size={15} className="text-[#A3E635]" />
              <span className="px-3.5 py-2 rounded-xl bg-[#102A21] border border-[#254638] text-[#A3E635] font-semibold">
                2. Planner DAG
              </span>
              <ArrowRight size={15} className="text-[#A3E635]" />
              <span className="px-3.5 py-2 rounded-xl bg-[#102A21] border border-[#254638] text-[#F0FDF4] font-semibold">
                3. Concurrent Execution &amp; A2A
              </span>
              <ArrowRight size={15} className="text-[#A3E635]" />
              <span className="px-3.5 py-2 rounded-xl bg-[#16A36A] text-[#F0FDF4] font-semibold">
                4. Verified Report
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {AGENTS.map((a) => {
                const Icon = a.icon
                return (
                  <div
                    key={a.name}
                    className="p-4 rounded-xl bg-[#102A21] border border-[#254638] hover:border-[#A3E635]/50 transition-all flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#193B2E] flex items-center justify-center text-[#A3E635] shrink-0">
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#F0FDF4]">{a.name}</div>
                      <div className="text-xs text-[#A7C4B6] mt-0.5">{a.role}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
