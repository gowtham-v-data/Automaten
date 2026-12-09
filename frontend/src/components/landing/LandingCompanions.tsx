import { Search, Mail, Code2, BarChart3, MousePointerClick, CalendarCheck } from 'lucide-react'
import Reveal from './Reveal'

const COMPANIONS = [
  {
    icon: Search,
    name: 'Research Assistant',
    desc: 'Breaks topics into sub-questions, inspects live pages, and produces cited Markdown reports.',
    task: '“Compare top 5 AI frameworks and cite official docs.”',
  },
  {
    icon: Mail,
    name: 'Email Assistant',
    desc: 'Connects with Gmail to triage threads, extract action items, and draft replies for approval.',
    task: '“Summarize unread client emails and draft follow-ups.”',
  },
  {
    icon: Code2,
    name: 'Coding Assistant',
    desc: 'Reads documentation tabs, writes Python/web code in your sandbox, and explains errors.',
    task: '“Extract the FastAPI example from this page and run tests.”',
  },
  {
    icon: BarChart3,
    name: 'Data Analyst',
    desc: 'Extracts structured metrics, tables, and lists from webpages and connected Google Sheets.',
    task: '“Pull pricing tiers from these 3 pages into a structured summary.”',
  },
  {
    icon: MousePointerClick,
    name: 'Web Automation Agent',
    desc: 'Navigates sites, fills forms, clicks controls, and pauses for approval on sensitive actions.',
    task: '“Open Wikipedia, search Quantum Computing, and extract key dates.”',
  },
  {
    icon: CalendarCheck,
    name: 'Personal Productivity Assistant',
    desc: 'Manages your Library notes, meeting resources, projects, and scheduled daily routines.',
    task: '“Every weekday at 9 AM, prepare my morning briefing.”',
  },
]

export default function LandingCompanions() {
  return (
    <section id="companions" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1A14]">
              Meet your AI companions.
            </h2>
            <p className="mt-4 text-[#5E5448] text-base leading-relaxed">
              Create, configure, duplicate, and manage specialized companions — each with custom instructions,
              persistent memory, attached files, and dedicated skills.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {COMPANIONS.map((c) => {
            const Icon = c.icon
            return (
              <Reveal key={c.name}>
                <div className="h-full p-6 rounded-2xl bg-white border border-[#E8DDD0] hover:border-[#C49B6C] hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-14px_rgba(156,116,72,0.2)] transition-all duration-500 ease-out flex flex-col justify-between gap-4">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-[#FAF5EC] border border-[#E3D4BF] flex items-center justify-center text-[#9C7448] mb-4">
                      <Icon size={20} />
                    </div>
                    <h3 className="text-base font-semibold text-[#1F1A14]">{c.name}</h3>
                    <p className="mt-2 text-sm text-[#5E5448] leading-relaxed">{c.desc}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0] text-xs font-medium text-[#7A5934]">
                    {c.task}
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
