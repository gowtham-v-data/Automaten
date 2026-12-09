import { useState } from 'react'
import { ChevronDown, HelpCircle } from 'lucide-react'
import Reveal from './Reveal'

interface FaqItem {
  question: string
  answer: string
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is AUTOMATEN?',
    answer:
      'AUTOMATEN is an agentic browser and intelligent workspace built with Electron, React, and FastAPI. It combines multi-tab web browsing with customizable AI companions, autonomous browser automation, a multi-agent orchestration engine, an integrated coding sandbox, and a RAG knowledge base.',
  },
  {
    question: 'How is AUTOMATEN different from a traditional browser?',
    answer:
      'Traditional browsers only render web pages and leave every click, summary, and workflow to you. AUTOMATEN embeds AI companions directly alongside your tabs, understands page context, remembers your knowledge base across sessions, and can plan and execute multi-step web tasks with your approval.',
  },
  {
    question: 'What are AI companions?',
    answer:
      'AI companions are specialized assistants you can create, customize, and manage inside AUTOMATEN—such as a Research Assistant, Coding Assistant, Data Analyst, or Email Assistant. Each companion has its own instructions, visual identity, memory, dedicated files, skills, and scheduled routines.',
  },
  {
    question: 'Can AUTOMATEN automate websites?',
    answer:
      'Yes. In the AUTOMATEN desktop application, autonomous agents can open websites, navigate pages, extract structured information, fill forms, and complete multi-step workflows. Sensitive or consequential actions pause for explicit human approval before proceeding.',
  },
  {
    question: 'Does AUTOMATEN support multiple AI models?',
    answer:
      'Yes. AUTOMATEN uses a provider-based model architecture supporting OpenAI, Google Gemini, Anthropic Claude, Groq, OpenRouter, and local private models through Ollama—so you can switch models per task or companion.',
  },
  {
    question: 'Does AUTOMATEN support Windows and macOS?',
    answer:
      'AUTOMATEN currently provides a downloadable Windows desktop installer (Windows 10/11 64-bit) via GitHub Releases. macOS support (Apple Silicon & Intel) is planned and marked Coming Soon with a release waitlist.',
  },
  {
    question: 'Is AUTOMATEN free?',
    answer:
      'AUTOMATEN is open-source software you can download and run with your own API keys or free local models via Ollama. Usage costs depend only on any third-party cloud LLM APIs you choose to connect.',
  },
  {
    question: 'How does AUTOMATEN protect user data?',
    answer:
      'AUTOMATEN enforces user-controlled permissions, approval gates before consequential actions, isolated browser sessions, encrypted credential storage, audit logs, and per-companion RAG access controls. For maximum privacy, you can run local models with Ollama so prompts stay on your machine.',
  },
]

export default function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx))
  }

  return (
    <section
      id="faq"
      className="relative py-24 sm:py-32 border-t border-[#E8DDD0] bg-gradient-to-b from-white via-[#FAF5EC] to-white"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF5EC] border border-[#E3D4BF] text-xs font-medium text-[#7A5934]">
              <HelpCircle className="w-3.5 h-3.5 text-[#9C7448]" />
              Frequently Asked Questions
            </span>
            <h2 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight text-[#1F1A14]">
              Everything you need to know
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#5E5448]">
              Clear answers about AUTOMATEN&apos;s capabilities, supported platforms, models, and security model.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx
            const panelId = `faq-panel-${idx}`
            const buttonId = `faq-button-${idx}`
            return (
              <Reveal key={item.question}>
                <div
                  className={`rounded-2xl border transition-all duration-300 ${
                    isOpen
                      ? 'bg-white border-[#C49B6C] shadow-sm'
                      : 'bg-white/80 border-[#E8DDD0] hover:border-[#C49B6C]/70'
                  }`}
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggle(idx)}
                      className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9C7448] rounded-2xl"
                    >
                      <span className="text-base sm:text-lg font-semibold text-[#1F1A14]">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#9C7448] shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="px-6 pb-5 text-sm sm:text-base text-[#5E5448] leading-relaxed"
                  >
                    {item.answer}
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
