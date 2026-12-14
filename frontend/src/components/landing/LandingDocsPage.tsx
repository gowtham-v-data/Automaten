import { useState } from 'react'
import {
  BookOpen,
  Search,
  Rocket,
  Globe,
  Bot,
  Workflow,
  Database,
  Code2,
  Clock,
  Plug,
  ShieldCheck,
  Copy,
  Check,
  ArrowRight,
  Download,
  ChevronRight,
} from 'lucide-react'
import { LANDING_CONFIG, IMPLEMENTED_INTEGRATIONS, MODEL_PROVIDERS } from '@/config/landingConfig'

interface LandingDocsPageProps {
  onNavigate: (path: string) => void
}

interface DocSection {
  id: string
  title: string
  icon: typeof BookOpen
  summary: string
}

const DOC_SECTIONS: DocSection[] = [
  { id: 'getting-started', title: 'Getting Started', icon: Rocket, summary: 'Install AUTOMATEN Desktop on Windows or run from source.' },
  { id: 'browser', title: 'AI Browser & Voice', icon: Globe, summary: 'Tabs, profiles, extensions, bookmarks, and voice navigation.' },
  { id: 'companions', title: 'AI Companions', icon: Bot, summary: 'Instructions, persistent memory, files, and role skills.' },
  { id: 'automation', title: 'Automation & Multi-Agent', icon: Workflow, summary: 'DOM tagging, safety approvals, LangGraph, and self-healing.' },
  { id: 'rag', title: 'RAG Knowledge Base', icon: Database, summary: 'PDF ingestion, Learning History, hybrid search & citations.' },
  { id: 'coding', title: 'Coding Workspace', icon: Code2, summary: 'Import page code, run Python sandbox, and preview HTML.' },
  { id: 'routines', title: 'Routines & Library', icon: Clock, summary: 'Cron schedules, event triggers, and project storage.' },
  { id: 'integrations', title: 'Integrations, MCP & Models', icon: Plug, summary: 'Gmail, Drive, GitHub MCP, and OpenAI / Gemini / Claude / Ollama.' },
  { id: 'security', title: 'Security & Troubleshooting', icon: ShieldCheck, summary: 'Permissions, credential storage, and common fixes.' },
]

function CopyBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard?.writeText(code)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="rounded-xl border border-[#E3D4BF] bg-[#FAF5EC] overflow-hidden">
      <div className="px-4 py-2 bg-[#F5EDE1] border-b border-[#E8DDD0] flex items-center justify-between text-xs text-[#5E5448]">
        <span className="font-mono">{label || 'Example'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#E3D4BF] text-[#7A5934] hover:border-[#9C7448] transition-colors cursor-pointer"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono text-[#1F1A14] overflow-x-auto leading-relaxed">
        {code}
      </pre>
    </div>
  )
}

export default function LandingDocsPage({ onNavigate }: LandingDocsPageProps) {
  const [query, setQuery] = useState('')
  const [activeId, setActiveId] = useState('getting-started')

  const filteredSections = DOC_SECTIONS.filter(
    (s) =>
      s.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      s.summary.toLowerCase().includes(query.trim().toLowerCase())
  )

  const jumpTo = (id: string) => {
    setActiveId(id)
    document.getElementById(`doc-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="bg-white min-h-screen">
      {/* Docs Top Header */}
      <section className="border-b border-[#E8DDD0] bg-gradient-to-b from-[#FAF5EC] to-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E3D4BF] text-xs font-medium text-[#7A5934]">
                <BookOpen size={13} className="text-[#9C7448]" />
                AUTOMATEN Documentation • {LANDING_CONFIG.version}
              </div>
              <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1F1A14]">
                Everything you need to build and work with AUTOMATEN.
              </h1>
              <p className="mt-3 text-base text-[#5E5448] leading-relaxed">
                Complete guides for installing the desktop browser, configuring AI companions, running autonomous multi-agent workflows, indexing knowledge bases, and connecting MCP servers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('/download')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9C7448] hover:bg-[#856038] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Download size={15} />
                Download Desktop
              </button>
              <a
                href={LANDING_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF5EC] border border-[#E3D4BF] text-[#1F1A14] text-sm font-medium transition-colors"
              >
                GitHub Repository
                <ArrowRight size={15} className="text-[#9C7448]" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Docs Layout: Sticky Sidebar + Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 lg:sticky lg:top-20 space-y-4">
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#85796B]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter docs topics..."
                aria-label="Filter documentation topics"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FAF5EC] border border-[#E3D4BF] text-sm text-[#1F1A14] placeholder-[#85796B] focus:outline-none focus:border-[#9C7448]"
              />
            </div>

            <nav aria-label="Documentation sections" className="space-y-1">
              {filteredSections.map((section) => {
                const Icon = section.icon
                const isActive = activeId === section.id
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => jumpTo(section.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-left text-sm transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#FAF5EC] border border-[#C49B6C] text-[#1F1A14] font-semibold'
                        : 'text-[#5E5448] hover:bg-[#FAF5EC]/70 hover:text-[#1F1A14] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon size={15} className={isActive ? 'text-[#9C7448]' : 'text-[#85796B]'} />
                      <span className="truncate">{section.title}</span>
                    </span>
                    <ChevronRight size={14} className="shrink-0 text-[#85796B]" />
                  </button>
                )
              })}
            </nav>
          </aside>

          {/* Documentation Content */}
          <div className="lg:col-span-9 space-y-14">
            {/* 1. Getting Started */}
            <article id="doc-getting-started" className="scroll-mt-24 space-y-5 pb-10 border-b border-[#E8DDD0]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">1. Getting Started</h2>
              <p className="text-sm sm:text-base text-[#5E5448] leading-relaxed">
                AUTOMATEN combines an Electron-based Chromium desktop browser, a React workspace UI, and a Python FastAPI agent backend. You can use AUTOMATEN in two ways:
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-2">
                  <div className="text-sm font-bold text-[#1F1A14]">AUTOMATEN Desktop (Windows)</div>
                  <p className="text-xs text-[#5E5448] leading-relaxed">
                    Full multi-tab Chromium browser, live DOM automation, saved passwords, extensions, local coding sandbox, and local Python backend.
                  </p>
                  <a
                    href={LANDING_CONFIG.platforms[0].downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C7448] hover:underline pt-1"
                  >
                    Download {LANDING_CONFIG.platforms[0].fileName} →
                  </a>
                </div>
                <div className="p-5 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-2">
                  <div className="text-sm font-bold text-[#1F1A14]">Source &amp; Local Development</div>
                  <p className="text-xs text-[#5E5448] leading-relaxed">
                    Clone the open-source repository to run the Electron desktop app, React UI, and FastAPI backend locally.
                  </p>
                  <a
                    href={LANDING_CONFIG.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C7448] hover:underline pt-1"
                  >
                    View on GitHub →
                  </a>
                </div>
              </div>
              <CopyBlock
                label="Quick local development setup (optional)"
                code={`git clone ${LANDING_CONFIG.githubUrl}.git
cd AUTOMATEN
npm install
pip install -r backend/requirements.txt
npm run dev`}
              />
            </article>

            {/* 2. AI Browser & Voice */}
            <article id="doc-browser" className="scroll-mt-24 space-y-4 pb-10 border-b border-[#E8DDD0]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">2. AI Browser &amp; Voice Navigation</h2>
              <p className="text-sm sm:text-base text-[#5E5448] leading-relaxed">
                AUTOMATEN Desktop renders real websites inside isolated Chromium webviews while keeping your AI companion sidebar synced with the active tab.
              </p>
              <ul className="grid sm:grid-cols-2 gap-3 text-sm text-[#5E5448]">
                {[
                  'Multiple tabs (with drag-and-drop reordering), isolated profiles, and window management',
                  'Native Copy, Cut, Paste, Select All & right-click context menus across UI and webpages',
                  'Global keyboard shortcuts (Ctrl+T/W/L/R/F/H/J, Ctrl+Shift+M for Voice, Alt+Left/Right)',
                  'Drag & drop URLs or local files onto the browser to open them in a new tab',
                  'Microphone voice commands (Web Speech live recognition + Whisper fallback) from the address bar',
                  'Bookmarks bar, browsing history, downloads & 1-click “Summarize to Knowledge Base”',
                ].map((item) => (
                  <li key={item} className="p-3.5 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0]">
                    {item}
                  </li>
                ))}
              </ul>
            </article>

            {/* 3. AI Companions */}
            <article id="doc-companions" className="scroll-mt-24 space-y-4 pb-10 border-b border-[#E8DDD0]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">3. AI Companions</h2>
              <p className="text-sm sm:text-base text-[#5E5448] leading-relaxed">
                Companions are reusable, role-specific assistants. Each companion stores its own system instructions, visual identity, persistent memory, attached files, skills, and authorized RAG collections.
              </p>
              <div className="p-5 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-2 text-sm text-[#5E5448]">
                <div className="font-semibold text-[#1F1A14]">How to create &amp; use a companion:</div>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>Open the <strong>Companions</strong> tab in the right sidebar and click <strong>New Companion</strong>.</li>
                  <li>Choose a role template (Researcher, Developer, Data Analyst, Recruiter, or custom) and set instructions.</li>
                  <li>Attach reference files or bind a Knowledge Base collection under the companion&apos;s settings.</li>
                  <li>Click <strong>Chat</strong> on any companion card to switch the active assistant immediately.</li>
                </ol>
              </div>
            </article>

            {/* 4. Automation & Multi-Agent */}
            <article id="doc-automation" className="scroll-mt-24 space-y-4 pb-10 border-b border-[#E8DDD0]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">4. Autonomous Browser &amp; Multi-Agent Runs</h2>
              <p className="text-sm sm:text-base text-[#5E5448] leading-relaxed">
                When you delegate a task, AUTOMATEN inspects up to 50 interactive DOM elements on the active tab, creates an inspectable execution plan, and executes actions step by step.
              </p>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div className="p-5 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-2">
                  <div className="font-semibold text-[#1F1A14]">Human-in-the-Loop Safety Gates</div>
                  <p className="text-xs text-[#5E5448] leading-relaxed">
                    Before submitting forms, sending emails, or executing write actions, AUTOMATEN pauses the run and prompts you to Approve or Cancel.
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-2">
                  <div className="font-semibold text-[#1F1A14]">Self-Healing Recovery</div>
                  <p className="text-xs text-[#5E5448] leading-relaxed">
                    If a page reloads or an element selector shifts, the Self-Healing monitor logs the error, refreshes DOM context, and retries safely.
                  </p>
                </div>
              </div>
            </article>

            {/* 5. RAG Knowledge Base */}
            <article id="doc-rag" className="scroll-mt-24 space-y-4 pb-10 border-b border-[#E8DDD0]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">5. RAG Knowledge Base &amp; Learning History</h2>
              <p className="text-sm sm:text-base text-[#5E5448] leading-relaxed">
                Upload PDFs, DOCX, Markdown, TXT, or code files into named collections—or summarize any tutorial webpage (like W3Schools or FastAPI docs) directly into your <strong>Learning History</strong> knowledge base so you can revisit and query what you studied on another day.
              </p>
              <p className="text-sm text-[#5E5448]">
                Retrieval combines SQLite FTS5 keyword search with vector similarity and reranking, returning cited snippets and abstaining when evidence is missing.
              </p>
            </article>

            {/* 6. Coding Workspace */}
            <article id="doc-coding" className="scroll-mt-24 space-y-4 pb-10 border-b border-[#E8DDD0]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">6. Coding Workspace</h2>
              <p className="text-sm sm:text-base text-[#5E5448] leading-relaxed">
                Open the integrated Coding Sandbox directly inside AUTOMATEN to write and run Python code, extract code blocks from the current documentation webpage with one click, preview HTML output in a browser tab, and ask the AI coding companion for debugging or line-by-line explanations.
              </p>
            </article>

            {/* 7. Routines & Library */}
            <article id="doc-routines" className="scroll-mt-24 space-y-4 pb-10 border-b border-[#E8DDD0]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">7. Routines &amp; Library</h2>
              <p className="text-sm sm:text-base text-[#5E5448] leading-relaxed">
                Schedule recurring workflows in the <strong>Routines</strong> panel using daily, hourly, cron expressions, or app-event/email triggers. Store project files, meeting resources, companion documents, and reusable skills in the <strong>Library</strong>.
              </p>
            </article>

            {/* 8. Integrations, MCP & Models */}
            <article id="doc-integrations" className="scroll-mt-24 space-y-5 pb-10 border-b border-[#E8DDD0]">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">8. Integrations, MCP &amp; Model Providers</h2>
              <p className="text-sm sm:text-base text-[#5E5448] leading-relaxed">
                Connect external services via OAuth/webhooks or add any HTTP or stdio MCP server (including GitHub MCP). In the MCP panel, you can ask questions in plain English using <strong>Ask Connected MCP Tools</strong>—no manual JSON query required.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-2.5">
                  <div className="text-sm font-bold text-[#1F1A14]">Supported Integrations</div>
                  <ul className="space-y-1.5 text-xs text-[#5E5448]">
                    {IMPLEMENTED_INTEGRATIONS.map((item) => (
                      <li key={item.name}>
                        <strong className="text-[#1F1A14]">{item.name}</strong> ({item.status}) — {item.desc}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-2.5">
                  <div className="text-sm font-bold text-[#1F1A14]">Model Providers</div>
                  <ul className="space-y-1.5 text-xs text-[#5E5448]">
                    {MODEL_PROVIDERS.map((m) => (
                      <li key={m.name}>
                        <strong className="text-[#1F1A14]">{m.name}</strong> — {m.detail}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <CopyBlock
                label="Example: Connecting GitHub MCP (HTTP)"
                code={`{
  "name": "GitHub MCP",
  "transport": "http",
  "url": "https://api.githubcopilot.com/mcp/",
  "headers": {
    "Authorization": "Bearer YOUR_GITHUB_PAT"
  }
}`}
              />
            </article>

            {/* 9. Security & Troubleshooting */}
            <article id="doc-security" className="scroll-mt-24 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">9. Security &amp; Troubleshooting</h2>
              <div className="space-y-3 text-sm text-[#5E5448]">
                <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0]">
                  <div className="font-semibold text-[#1F1A14]">Using local models with Ollama</div>
                  <p className="mt-1 text-xs">
                    Start Ollama locally on port <code className="text-[#9C7448]">11434</code>, open Settings → Models in AUTOMATEN, and select your installed Ollama model (e.g., <code className="text-[#9C7448]">llama3.2</code>) for 100% local inference.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0]">
                  <div className="font-semibold text-[#1F1A14]">GitHub MCP returns HTTP 401</div>
                  <p className="mt-1 text-xs">
                    Add your GitHub Personal Access Token as <code className="text-[#9C7448]">Authorization: Bearer &lt;token&gt;</code> in the MCP server headers and click Refresh to discover tools.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  )
}
