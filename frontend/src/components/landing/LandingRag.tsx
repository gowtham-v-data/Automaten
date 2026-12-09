import { FileUp, FileText, Globe, Scissors, Search, Sparkles, Quote } from 'lucide-react'
import Reveal from './Reveal'

const PIPELINE = [
  { icon: FileUp, title: 'Document Ingestion', desc: 'Upload files or auto-save studied webpages' },
  { icon: FileText, title: 'PDF & File Processing', desc: 'Extracts text from PDF, DOCX, TXT, MD & code' },
  { icon: Globe, title: 'Web Content Extraction', desc: 'Indexes active tab content & Learning History' },
  { icon: Scissors, title: 'Chunking & Embeddings', desc: 'Splits documents into semantic vector chunks' },
  { icon: Search, title: 'Vector & Hybrid Search', desc: 'Combines SQLite FTS5 keyword + vector similarity' },
  { icon: Sparkles, title: 'Reranking', desc: 'Scores top passages for precision context' },
  { icon: Quote, title: 'Context-Aware Citations', desc: 'Grounded answers with source references' },
]

export default function LandingRag() {
  return (
    <section className="py-20 bg-[#0B241B]/60 border-y border-[#254638]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#F0FDF4]">
              Give your AI the knowledge it needs.
            </h2>
            <p className="mt-4 text-[#A7C4B6] text-base">
              Built-in RAG pipeline turns your PDFs, notes, and summarized webpages into searchable
              knowledge with source citations and abstention when evidence is missing.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PIPELINE.map((step, i) => {
            const Icon = step.icon
            return (
              <Reveal key={step.title}>
                <div className="relative h-full p-5 rounded-2xl bg-[#102A21] border border-[#254638] hover:border-[#16A36A] transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-lg bg-[#193B2E] flex items-center justify-center text-[#A3E635]">
                      <Icon size={18} />
                    </div>
                    <span className="text-[11px] font-mono text-[#A7C4B6]">0{i + 1}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#F0FDF4]">{step.title}</h3>
                  <p className="mt-1.5 text-xs text-[#A7C4B6] leading-relaxed">{step.desc}</p>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
