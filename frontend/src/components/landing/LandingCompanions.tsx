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
    <section id="companions" className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#F0FDF4]">
              Meet your AI companions.
            </h2>
            <p className="mt-4 text-[#A7C4B6] text-base">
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
                <div className="h-full p-6 rounded-2xl bg-[#102A21] border border-[#254638] hover:border-[#A3E635]/60 transition-all flex flex-col justify-between gap-4">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-[#193B2E] border border-[#254638] flex items-center justify-center text-[#16A36A] mb-4">
                      <Icon size={20} />
                    </div>
                    <h3 className="text-base font-semibold text-[#F0FDF4]">{c.name}</h3>
                    <p className="mt-2 text-sm text-[#A7C4B6] leading-relaxed">{c.desc}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#071B16] border border-[#254638] text-xs text-[#A3E635]">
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
