import {
  ShieldCheck,
  KeyRound,
  Lock,
  Layers,
  FileSearch,
  UserCheck,
  DatabaseZap,
} from 'lucide-react'
import Reveal from './Reveal'

const SECURITY_CONTROLS = [
  {
    icon: UserCheck,
    title: 'User-Controlled Permissions',
    desc: 'Every companion, MCP server, and tool integration operates within scopes you explicitly enable and can revoke at any time.',
  },
  {
    icon: ShieldCheck,
    title: 'Approval Before Consequential Actions',
    desc: 'Before sending emails, submitting web forms, writing files, or modifying external services, AUTOMATEN pauses for your explicit confirmation.',
  },
  {
    icon: KeyRound,
    title: 'Secure Credential Handling',
    desc: 'API keys and OAuth tokens are stored in dedicated credential records rather than hardcoded in prompts or page scripts.',
  },
  {
    icon: Layers,
    title: 'Isolated Browser Sessions',
    desc: 'Separate browser profiles and isolated webview partitions keep work, personal, and automated sessions cleanly separated.',
  },
  {
    icon: Lock,
    title: 'Encrypted Sensitive Data',
    desc: 'Sensitive credentials and local tokens are encrypted at rest and transmitted over HTTPS/TLS when communicating with configured providers.',
  },
  {
    icon: FileSearch,
    title: 'Transparent Audit Logs',
    desc: 'Inspect execution traces, agent steps, MCP tool calls, and automation logs in real time so nothing happens behind closed doors.',
  },
  {
    icon: DatabaseZap,
    title: 'RAG Access Control',
    desc: 'Assign specific knowledge bases to specific companions so each assistant only retrieves from the collections you authorize.',
  },
]

export default function LandingSecurity() {
  return (
    <section
      id="security"
      className="relative py-24 sm:py-32 border-t border-[#E8DDD0] bg-gradient-to-b from-white via-[#FAF5EC] to-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF5EC] border border-[#E3D4BF] text-xs font-medium text-[#7A5934]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#9C7448]" />
              Security &amp; Privacy Architecture
            </span>
            <h2 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight text-[#1F1A14]">
              Powerful AI. You stay in control.
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#5E5448] leading-relaxed">
              AUTOMATEN is built around explicit user consent, transparent execution traces, and strict separation between browsing, credentials, and AI actions.
            </p>
          </div>
        </Reveal>

        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SECURITY_CONTROLS.map((item, i) => {
            const Icon = item.icon
            const isLast = i === SECURITY_CONTROLS.length - 1
            return (
              <Reveal
                key={item.title}
                className={isLast ? 'sm:col-span-2 lg:col-span-3' : ''}
              >
                <div
                  className={`h-full p-6 rounded-2xl bg-white border border-[#E8DDD0] hover:border-[#C49B6C] hover:shadow-[0_14px_36px_-14px_rgba(156,116,72,0.18)] transition-all duration-500 ${
                    isLast ? 'lg:flex lg:items-center lg:gap-6' : ''
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-[#FAF5EC] border border-[#E3D4BF] flex items-center justify-center text-[#9C7448] shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className={isLast ? 'mt-4 lg:mt-0' : 'mt-4'}>
                    <h3 className="text-lg font-semibold text-[#1F1A14]">{item.title}</h3>
                    <p className="mt-2 text-sm text-[#5E5448] leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>

        <Reveal>
          <div className="mt-10 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#5E5448]">
            <span>
              <strong className="text-[#1F1A14]">Honest architecture note:</strong> When using cloud LLM providers (OpenAI, Gemini, Claude, Groq), prompts and retrieved context are sent to the provider you configure. For fully local inference, pair AUTOMATEN with <strong className="text-[#9C7448]">Ollama</strong>.
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
