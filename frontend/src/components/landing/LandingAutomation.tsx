import { useState } from 'react'
import { CheckCircle2, ShieldAlert, Play, Loader2 } from 'lucide-react'
import Reveal from './Reveal'

const STEPS = [
  { step: 1, title: 'User describes a task', detail: '“Open Wikipedia, search Quantum Computing, and summarize key milestones.”' },
  { step: 2, title: 'CLOVER creates an execution plan', detail: 'Breaks the goal into safe, inspectable browser actions.' },
  { step: 3, title: 'AI agent opens websites', detail: 'Navigates active Chromium tab and indexes up to 50 interactive elements.' },
  { step: 4, title: 'Agent navigates & extracts information', detail: 'Types queries, clicks results, scrolls sections, and captures page text.' },
  { step: 5, title: 'Human approval before sensitive actions', detail: 'Pauses for explicit confirmation before submitting forms or write actions.' },
  { step: 6, title: 'CLOVER verifies & reports completion', detail: 'Validates the extracted output and delivers a clean summary.' },
]

export default function LandingAutomation() {
  const [activeStep, setActiveStep] = useState(5)

  return (
    <section id="automation" className="py-20 bg-[#0B241B]/60 border-y border-[#254638]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#F0FDF4]">
              Tell CLOVER what to do. Watch it get done.
            </h2>
            <p className="mt-4 text-[#A7C4B6] text-base">
              Every autonomous run follows a transparent multi-step plan with pause, cancel, and approval
              gates before consequential actions.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Timeline */}
          <div className="lg:col-span-7 space-y-3">
            {STEPS.map((s) => {
              const done = s.step < activeStep
              const current = s.step === activeStep
              return (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setActiveStep(s.step)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                    current
                      ? 'bg-[#193B2E] border-[#16A36A] shadow-lg shadow-[#16A36A]/10'
                      : 'bg-[#102A21] border-[#254638] hover:border-[#16A36A]/50'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {done ? (
                      <CheckCircle2 size={18} className="text-[#16A36A]" />
                    ) : current ? (
                      <Loader2 size={18} className="text-[#A3E635] animate-spin" />
                    ) : (
                      <span className="w-[18px] h-[18px] rounded-full border border-[#254638] inline-flex items-center justify-center text-[10px] text-[#A7C4B6]">
                        {s.step}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#F0FDF4]">
                      {s.step}. {s.title}
                    </div>
                    <div className="text-xs text-[#A7C4B6] mt-1">{s.detail}</div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Human Approval Card */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#102A21] border border-[#254638] space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#A3E635]">
                Interactive Safety Gate
              </span>
              <span className="text-xs text-[#A7C4B6]">Step {activeStep} of 6</span>
            </div>

            <div className="p-4 rounded-xl bg-[#071B16] border border-amber-500/40 space-y-3">
              <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold">
                <ShieldAlert size={17} />
                Approval Required
              </div>
              <p className="text-xs text-[#A7C4B6] leading-relaxed">
                Agent requests permission to execute a sensitive action (<code className="text-[#A3E635]">submit / write</code>).
                You remain in full control to approve or cancel.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveStep(6)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#16A36A] hover:bg-[#158f5e] text-[#F0FDF4] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Play size={12} /> Approve Action
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#193B2E] hover:bg-[#254638] text-[#A7C4B6] text-xs font-medium"
                >
                  Reset Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
