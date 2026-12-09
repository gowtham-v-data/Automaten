import { Wrench, Mic, Code2, Cpu, Plug, CheckCircle2, Terminal } from 'lucide-react'
import { IMPLEMENTED_INTEGRATIONS, MODEL_PROVIDERS } from '@/config/landingConfig'
import Reveal from './Reveal'

export default function LandingShowcase() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 9. Self-Healing Automation + 10. Voice-Controlled Browser */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Reveal>
            <div className="h-full p-6 sm:p-8 rounded-2xl bg-white border border-[#E8DDD0] hover:border-[#C49B6C] transition-all duration-500 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9C7448]">
                <Wrench size={15} /> Self-Healing Automation
              </div>
              <h3 className="text-2xl font-bold text-[#1F1A14]">Automation that learns to recover.</h3>
              <p className="text-sm text-[#5E5448] leading-relaxed">
                When a selector changes or an action fails, AUTOMATEN logs the workflow error, diagnoses the
                root cause, attempts safe recovery, and reports the outcome in the Healing monitor.
              </p>
              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#7A5934]">
                  <span>Detected: Element index shifted after page reload</span>
                  <span>Diagnosing...</span>
                </div>
                <div className="flex items-center justify-between text-[#1F1A14] font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-[#9C7448]" /> Recovered via refreshed DOM context
                  </span>
                  <span className="text-[#9C7448]">Resolved</span>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal>
            <div className="h-full p-6 sm:p-8 rounded-2xl bg-white border border-[#E8DDD0] hover:border-[#C49B6C] transition-all duration-500 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9C7448]">
                <Mic size={15} /> Voice-Controlled Browser
              </div>
              <h3 className="text-2xl font-bold text-[#1F1A14]">Your browser listens when you speak.</h3>
              <p className="text-sm text-[#5E5448] leading-relaxed">
                Click the microphone in the address bar to navigate to sites or trigger research tasks with
                natural spoken commands.
              </p>
              <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0] space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-[#9C7448] flex items-center justify-center text-white">
                    <Mic size={15} />
                  </span>
                  <div className="flex items-center gap-1">
                    {[12, 22, 16, 26, 18, 14, 24, 15].map((h, idx) => (
                      <span
                        key={idx}
                        className="w-1 rounded-full bg-[#C49B6C]"
                        style={{ height: `${h}px` }}
                      />
                    ))}
                  </div>
                </div>
                <div className="text-xs text-[#1F1A14] italic">
                  “Research the top five AI companies and prepare a comparison report.”
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* 11. Coding Workspace */}
        <Reveal>
          <div className="p-6 sm:p-8 rounded-2xl bg-[#FAF5EC] border border-[#E8DDD0] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9C7448]">
                <Code2 size={15} /> Integrated Coding Workspace
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#1F1A14]">
                Research, code, and build in one place.
              </h3>
              <p className="text-sm text-[#5E5448] leading-relaxed">
                Import code directly from tutorial pages (like W3Schools or MDN) into your sandboxed Python
                editor, run tests, ask the AI coding companion for debugging or explanations, and preview HTML
                in a browser tab.
              </p>
              <div className="flex flex-wrap gap-2 text-xs text-[#1F1A14]">
                {['Code Editor', 'AI Coding Companion', 'Sandbox Runner', 'Project Files', 'Debugging & Explanations'].map(
                  (tag) => (
                    <span key={tag} className="px-2.5 py-1 rounded-lg bg-white border border-[#E3D4BF]">
                      {tag}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl bg-white border border-[#E3D4BF] shadow-sm overflow-hidden text-xs font-mono">
              <div className="px-3 py-2 bg-[#F5EDE1] border-b border-[#E8DDD0] flex items-center justify-between text-[#5E5448]">
                <span>main.py — Coding Sandbox</span>
                <span className="text-[#7A5934] font-medium">From Page • Run Python • Preview Tab</span>
              </div>
              <pre className="p-4 text-[#1F1A14] overflow-x-auto leading-relaxed">
{`def analyze_items(items: list[str]) -> dict[str, int]:
    """Count occurrences cleanly."""
    return {item: items.count(item) for item in set(items)}

print(analyze_items(["AUTOMATEN", "ai", "AUTOMATEN"]))`}
              </pre>
              <div className="px-4 py-2.5 bg-[#FAF5EC] border-t border-[#E8DDD0] flex items-center gap-2 text-[#7A5934]">
                <Terminal size={13} className="text-[#9C7448]" />
                <span>Exit 0 • {`{'AUTOMATEN': 2, 'ai': 1}`}</span>
              </div>
            </div>
          </div>
        </Reveal>

        {/* 12. AI Integrations & Model Providers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Reveal>
            <div className="h-full p-6 rounded-2xl bg-white border border-[#E8DDD0] space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9C7448]">
                <Plug size={15} /> Connected Apps &amp; MCP
              </div>
              <h3 className="text-xl font-bold text-[#1F1A14]">Integrations &amp; External APIs</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {IMPLEMENTED_INTEGRATIONS.map((item) => (
                  <div key={item.name} className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1F1A14]">{item.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E3D4BF] text-[#7A5934]">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5E5448] mt-1">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal>
            <div className="h-full p-6 rounded-2xl bg-white border border-[#E8DDD0] space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9C7448]">
                <Cpu size={15} /> Provider-Based Architecture
              </div>
              <h3 className="text-xl font-bold text-[#1F1A14]">Cloud &amp; Local AI Models</h3>
              <p className="text-xs text-[#5E5448]">
                Bring your own API keys or run 100% locally with Ollama. Switch default models anytime.
              </p>
              <div className="space-y-2.5">
                {MODEL_PROVIDERS.map((m) => (
                  <div
                    key={m.name}
                    className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DDD0] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#1F1A14]">{m.name}</div>
                      <div className="text-[11px] text-[#5E5448]">{m.detail}</div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white text-[#7A5934] border border-[#E3D4BF]">
                      {m.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
