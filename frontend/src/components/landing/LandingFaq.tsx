import { useState } from 'react'
import { ChevronDown, HelpCircle } from 'lucide-react'
import Reveal from './Reveal'

interface FaqItem {
  question: string
  answer: string
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is CLOVER?',
    answer:
      'CLOVER is an agentic browser and intelligent workspace built with Electron, React, and FastAPI. It combines multi-tab web browsing with customizable AI companions, autonomous browser automation, a multi-agent orchestration engine, an integrated coding sandbox, and a RAG knowledge base.',
  },
  {
    question: 'How is CLOVER different from a traditional browser?',
    answer:
      'Traditional browsers only render web pages and leave every click, summary, and workflow to you. CLOVER embeds AI companions directly alongside your tabs, understands page context, remembers your knowledge base across sessions, and can plan and execute multi-step web tasks with your approval.',
  },
  {
    question: 'What are AI companions?',
    answer:
      'AI companions are specialized assistants you can create, customize, and manage inside CLOVER—such as a Research Assistant, Coding Assistant, Data Analyst, or Email Assistant. Each companion has its own instructions, visual identity, memory, dedicated files, skills, and scheduled routines.',
  },
  {
    question: 'Can CLOVER automate websites?',
    answer:
      'Yes. In the CLOVER desktop application, autonomous agents can open websites, navigate pages, extract structured information, fill forms, and complete multi-step workflows. Sensitive or consequential actions pause for explicit human approval before proceeding.',
  },
  {
    question: 'Does CLOVER support multiple AI models?',
    answer:
      'Yes. CLOVER uses a provider-based model architecture supporting OpenAI, Google Gemini, Anthropic Claude, Groq, OpenRouter, and local private models through Ollama—so you can switch models per task or companion.',
  },
  {
    question: 'Does CLOVER support Windows and macOS?',
    answer:
      'CLOVER currently provides a downloadable Windows desktop installer (Windows 10/11 64-bit) via GitHub Releases, plus a live Web Workspace. macOS support (Apple Silicon & Intel) is planned and marked Coming Soon with a release waitlist.',
  },
  {
    question: 'Is CLOVER free?',
    answer:
      'CLOVER is open-source software you can download and run with your own API keys or free local models via Ollama. Usage costs depend only on any third-party cloud LLM APIs you choose to connect.',
  },
  {
    question: 'How does CLOVER protect user data?',
    answer:
      'CLOVER enforces user-controlled permissions, approval gates before consequential actions, isolated browser sessions, encrypted credential storage, audit logs, and per-companion RAG access controls. For maximum privacy, you can run local models with Ollama so prompts stay on your machine.',
  },
]

export default function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx))
  }

  return (
    <section id="faq" className="relative py-24 sm:py-32 border-t border-[#254638]/60 bg-[#0B241B]/45">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#102A21] border border-[#254638] text-xs font-medium text-[#A3E635]">
              <HelpCircle className="w-3.5 h-3.5" />
              Frequently Asked Questions
            </span>
            <h2 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight text-[#F0FDF4]">
              Everything you need to know
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#A7C4B6]">
              Clear answers about CLOVER&apos;s capabilities, supported platforms, models, and security model.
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
                  className={`rounded-2xl border transition-colors ${
                    isOpen
                      ? 'bg-[#102A21] border-[#16A36A]/60'
                      : 'bg-[#102A21]/70 border-[#254638] hover:border-[#16A36A]/40'
                  }`}
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggle(idx)}
                      className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635] rounded-2xl"
                    >
                      <span className="text-base sm:text-lg font-semibold text-[#F0FDF4]">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#A3E635] shrink-0 transition-transform duration-200 ${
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
                    className="px-6 pb-5 text-sm sm:text-base text-[#A7C4B6] leading-relaxed"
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
