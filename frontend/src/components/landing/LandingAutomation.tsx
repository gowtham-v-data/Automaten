import { useState } from 'react'
import { CheckCircle2, ShieldAlert, Play, Loader2 } from 'lucide-react'
import Reveal from './Reveal'

const STEPS = [
  { step: 1, title: 'User describes a task', detail: '“Open Wikipedia, search Quantum Computing, and summarize key milestones.”' },
  { step: 2, title: 'AUTOMATEN creates an execution plan', detail: 'Breaks the goal into safe, inspectable browser actions.' },
  { step: 3, title: 'AI agent opens websites', detail: 'Navigates active Chromium tab and indexes up to 50 interactive elements.' },
  { step: 4, title: 'Agent navigates & extracts information', detail: 'Types queries, clicks results, scrolls sections, and captures page text.' },
  { step: 5, title: 'Human approval before sensitive actions', detail: 'Pauses for explicit confirmation before submitting forms or write actions.' },
  { step: 6, title: 'AUTOMATEN verifies & reports completion', detail: 'Validates the extracted output and delivers a clean summary.' },
]

export default function LandingAutomation() {
  const [activeStep, setActiveStep] = useState(5)

  return (
    <section
      id="automation"
      className="py-24 bg-gradient-to-b from-white via-[#FAF5EC] to-white border-y border-[#E8DDD0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1A14]">
              Tell AUTOMATEN what to do. Watch it get done.
            </h2>
            <p className="mt-4 text-[#5E5448] text-base leading-relaxed">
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
                  className={`w-full text-left p-4 rounded-2xl border transition-all duration-300 flex items-start gap-3.5 cursor-pointer ${
                    current
                      ? 'bg-white border-[#9C7448] shadow-[0_12px_32px_-12px_rgba(156,116,72,0.22)]'
                      : 'bg-white/80 border-[#E8DDD0] hover:border-[#C49B6C]'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {done ? (
                      <CheckCircle2 size={18} className="text-[#9C7448]" />
                    ) : current ? (
                      <Loader2 size={18} className="text-[#9C7448] animate-spin" />
                    ) : (
                      <span className="w-[18px] h-[18px] rounded-full border border-[#D6C5AF] inline-flex items-center justify-center text-[10px] text-[#85796B]">
                        {s.step}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#1F1A14]">
                      {s.step}. {s.title}
                    </div>
                    <div className="text-xs text-[#5E5448] mt-1">{s.detail}</div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Human Approval Card */}
          <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-[#E8DDD0] shadow-[0_14px_36px_-14px_rgba(120,90,56,0.14)] space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#9C7448]">
                Interactive Safety Gate
              </span>
              <span className="text-xs text-[#85796B]">Step {activeStep} of 6</span>
            </div>

            <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#E3D4BF] space-y-3">
              <div className="flex items-center gap-2 text-[#7A5934] text-sm font-semibold">
                <ShieldAlert size={17} className="text-[#9C7448]" />
                Approval Required
              </div>
              <p className="text-xs text-[#5E5448] leading-relaxed">
                Agent requests permission to execute a sensitive action (<code className="text-[#9C7448] font-semibold">submit / write</code>).
                You remain in full control to approve or cancel.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveStep(6)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#9C7448] hover:bg-[#856038] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Play size={12} /> Approve Action
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#F2E7D8] border border-[#E3D4BF] text-[#5E5448] text-xs font-medium transition-colors cursor-pointer"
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
