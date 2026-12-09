import { Wrench, Mic, Code2, Cpu, Plug, CheckCircle2, Terminal } from 'lucide-react'
import { IMPLEMENTED_INTEGRATIONS, MODEL_PROVIDERS } from '@/config/landingConfig'
import Reveal from './Reveal'

export default function LandingShowcase() {
  return (
    <section className="py-20 space-y-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 9. Self-Healing Automation + 10. Voice-Controlled Browser */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Reveal>
            <div className="h-full p-6 sm:p-8 rounded-2xl bg-[#102A21] border border-[#254638] space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
                <Wrench size={15} /> Self-Healing Automation
              </div>
              <h3 className="text-2xl font-bold text-[#F0FDF4]">Automation that learns to recover.</h3>
              <p className="text-sm text-[#A7C4B6] leading-relaxed">
                When a selector changes or an action fails, CLOVER logs the workflow error, diagnoses the
                root cause, attempts safe recovery, and reports the outcome in the Healing monitor.
              </p>
              <div className="p-4 rounded-xl bg-[#071B16] border border-[#254638] space-y-2 text-xs">
                <div className="flex items-center justify-between text-amber-300">
                  <span>Detected: Element index shifted after page reload</span>
                  <span>Diagnosing...</span>
                </div>
                <div className="flex items-center justify-between text-[#16A36A]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 size={13} /> Recovered via refreshed DOM context
                  </span>
                  <span>Resolved</span>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal>
            <div className="h-full p-6 sm:p-8 rounded-2xl bg-[#102A21] border border-[#254638] space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
                <Mic size={15} /> Voice-Controlled Browser
              </div>
              <h3 className="text-2xl font-bold text-[#F0FDF4]">Your browser listens when you speak.</h3>
              <p className="text-sm text-[#A7C4B6] leading-relaxed">
                Click the microphone in the address bar to navigate to sites or trigger research tasks with
                natural spoken commands.
              </p>
              <div className="p-4 rounded-xl bg-[#071B16] border border-[#254638] space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-[#16A36A] flex items-center justify-center text-[#F0FDF4]">
                    <Mic size={15} />
                  </span>
                  <div className="flex items-center gap-1">
                    {[12, 22, 16, 26, 18, 14, 24, 15].map((h, idx) => (
                      <span
                        key={idx}
                        className="w-1 rounded-full bg-[#A3E635]/80"
                        style={{ height: `${h}px` }}
                      />
                    ))}
                  </div>
                </div>
                <div className="text-xs text-[#F0FDF4] italic">
                  “Research the top five AI companies and prepare a comparison report.”
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        {/* 11. Coding Workspace */}
        <Reveal>
          <div className="p-6 sm:p-8 rounded-2xl bg-[#0B241B] border border-[#254638] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
                <Code2 size={15} /> Integrated Coding Workspace
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#F0FDF4]">
                Research, code, and build in one place.
              </h3>
              <p className="text-sm text-[#A7C4B6] leading-relaxed">
                Import code directly from tutorial pages (like W3Schools or MDN) into your sandboxed Python
                editor, run tests, ask the AI coding companion for debugging or explanations, and preview HTML
                in a browser tab.
              </p>
              <div className="flex flex-wrap gap-2 text-xs text-[#F0FDF4]">
                {['Code Editor', 'AI Coding Companion', 'Sandbox Runner', 'Project Files', 'Debugging & Explanations'].map(
                  (tag) => (
                    <span key={tag} className="px-2.5 py-1 rounded-lg bg-[#102A21] border border-[#254638]">
                      {tag}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl bg-[#071B16] border border-[#254638] overflow-hidden text-xs font-mono">
              <div className="px-3 py-2 bg-[#102A21] border-b border-[#254638] flex items-center justify-between text-[#A7C4B6]">
                <span>main.py — Coding Sandbox</span>
                <span className="text-[#A3E635]">From Page • Run Python • Preview Tab</span>
              </div>
              <pre className="p-4 text-[#F0FDF4] overflow-x-auto leading-relaxed">
{`def analyze_items(items: list[str]) -> dict[str, int]:
    """Count occurrences cleanly."""
    return {item: items.count(item) for item in set(items)}

print(analyze_items(["clover", "ai", "clover"]))`}
              </pre>
              <div className="px-4 py-2.5 bg-[#0B241B] border-t border-[#254638] flex items-center gap-2 text-[#A3E635]">
                <Terminal size={13} />
                <span>Exit 0 • {`{'clover': 2, 'ai': 1}`}</span>
              </div>
            </div>
          </div>
        </Reveal>

        {/* 12. AI Integrations & Model Providers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Reveal>
            <div className="h-full p-6 rounded-2xl bg-[#102A21] border border-[#254638] space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
                <Plug size={15} /> Connected Apps &amp; MCP
              </div>
              <h3 className="text-xl font-bold text-[#F0FDF4]">Integrations &amp; External APIs</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {IMPLEMENTED_INTEGRATIONS.map((item) => (
                  <div key={item.name} className="p-3 rounded-xl bg-[#071B16] border border-[#254638]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F0FDF4]">{item.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#193B2E] text-[#A3E635]">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A7C4B6] mt-1">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal>
            <div className="h-full p-6 rounded-2xl bg-[#102A21] border border-[#254638] space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A3E635]">
                <Cpu size={15} /> Provider-Based Architecture
              </div>
              <h3 className="text-xl font-bold text-[#F0FDF4]">Cloud &amp; Local AI Models</h3>
              <p className="text-xs text-[#A7C4B6]">
                Bring your own API keys or run 100% locally with Ollama. Switch default models anytime.
              </p>
              <div className="space-y-2.5">
                {MODEL_PROVIDERS.map((m) => (
                  <div
                    key={m.name}
                    className="p-3 rounded-xl bg-[#071B16] border border-[#254638] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#F0FDF4]">{m.name}</div>
                      <div className="text-[11px] text-[#A7C4B6]">{m.detail}</div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#16A36A]/20 text-[#A3E635] border border-[#16A36A]/40">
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
