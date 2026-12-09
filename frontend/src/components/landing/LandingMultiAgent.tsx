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
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1A14]">
              One goal. Multiple intelligent agents.
            </h2>
            <p className="mt-4 text-[#5E5448] text-base leading-relaxed">
              AUTOMATEN’s LangGraph orchestrator splits complex goals across specialized agents that execute
              concurrently, exchange A2A messages, and spawn background subtasks.
            </p>
          </div>
        </Reveal>

        {/* Visual Collaboration Diagram */}
        <Reveal className="mt-12">
          <div className="p-6 sm:p-8 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-6">
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              <span className="px-3.5 py-2 rounded-xl bg-white border border-[#C49B6C] text-[#1F1A14] font-semibold">
                1. Goal Input
              </span>
              <ArrowRight size={15} className="text-[#9C7448]" />
              <span className="px-3.5 py-2 rounded-xl bg-white border border-[#E8DDD0] text-[#7A5934] font-semibold">
                2. Planner DAG
              </span>
              <ArrowRight size={15} className="text-[#9C7448]" />
              <span className="px-3.5 py-2 rounded-xl bg-white border border-[#E8DDD0] text-[#1F1A14] font-semibold">
                3. Concurrent Execution &amp; A2A
              </span>
              <ArrowRight size={15} className="text-[#9C7448]" />
              <span className="px-3.5 py-2 rounded-xl bg-[#9C7448] text-white font-semibold">
                4. Verified Report
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {AGENTS.map((a) => {
                const Icon = a.icon
                return (
                  <div
                    key={a.name}
                    className="p-4 rounded-xl bg-white border border-[#E8DDD0] hover:border-[#C49B6C] hover:shadow-sm transition-all duration-300 flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#FAF5EC] border border-[#E3D4BF] flex items-center justify-center text-[#9C7448] shrink-0">
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#1F1A14]">{a.name}</div>
                      <div className="text-xs text-[#5E5448] mt-0.5">{a.role}</div>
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
