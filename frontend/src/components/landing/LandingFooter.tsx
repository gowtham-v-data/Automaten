import { useState } from 'react'
import { X, Github, Mail, ExternalLink } from 'lucide-react'
import { LANDING_CONFIG } from '@/config/landingConfig'
import CloverLogo from './CloverLogo'

interface LandingFooterProps {
  onNavigate: (path: string) => void
  onOpenWebApp: () => void
}

export default function LandingFooter({ onNavigate, onOpenWebApp }: LandingFooterProps) {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null)

  return (
    <footer className="border-t border-[#E8DDD0] bg-[#FAF5EC] pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#E8DDD0]">
          {/* Brand column */}
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <CloverLogo size={32} />
              <span className="text-lg font-bold tracking-wider text-[#1F1A14]">
                {LANDING_CONFIG.brandName}
              </span>
            </button>
            <p className="text-sm text-[#5E5448] leading-relaxed max-w-sm">
              Your Browser. Your AI. Your Rules. CLOVER is an agentic desktop browser combining real multi-tab browsing, customizable AI companions, autonomous workflows, and local-first knowledge bases.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href={LANDING_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CLOVER on GitHub"
                className="p-2.5 rounded-xl bg-white border border-[#E8DDD0] text-[#5E5448] hover:text-[#1F1A14] hover:border-[#C49B6C] transition-colors"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${LANDING_CONFIG.contactEmail}`}
                aria-label="Contact CLOVER"
                className="p-2.5 rounded-xl bg-white border border-[#E8DDD0] text-[#5E5448] hover:text-[#1F1A14] hover:border-[#C49B6C] transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Product links */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1F1A14]">
              Product
            </h4>
            <ul className="space-y-2.5 text-sm text-[#5E5448]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/features')}
                  className="hover:text-[#9C7448] transition-colors cursor-pointer"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/companions')}
                  className="hover:text-[#9C7448] transition-colors cursor-pointer"
                >
                  AI Companions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/download')}
                  className="hover:text-[#9C7448] transition-colors cursor-pointer"
                >
                  Download
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenWebApp}
                  className="hover:text-[#9C7448] transition-colors cursor-pointer"
                >
                  Web Workspace
                </button>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1F1A14]">
              Resources
            </h4>
            <ul className="space-y-2.5 text-sm text-[#5E5448]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/docs')}
                  className="hover:text-[#9C7448] font-medium text-[#7A5934] transition-colors cursor-pointer"
                >
                  Documentation
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/security')}
                  className="hover:text-[#9C7448] transition-colors cursor-pointer"
                >
                  Security &amp; Privacy
                </button>
              </li>
              <li>
                <a
                  href={LANDING_CONFIG.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#9C7448] transition-colors"
                >
                  GitHub Repository <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${LANDING_CONFIG.contactEmail}`}
                  className="hover:text-[#9C7448] transition-colors"
                >
                  Contact ({LANDING_CONFIG.contactEmail})
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1F1A14]">
              Legal
            </h4>
            <ul className="space-y-2.5 text-sm text-[#5E5448]">
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="hover:text-[#9C7448] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="hover:text-[#9C7448] transition-colors cursor-pointer"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#85796B]">
          <p>&copy; {new Date().getFullYear()} CLOVER Agentic Browser. Open-source software.</p>
          <p>Current Desktop Release: {LANDING_CONFIG.version}</p>
        </div>
      </div>

      {/* Legal Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A14]/45 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-[#E8DDD0] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8DDD0]">
              <h3 className="text-lg font-bold text-[#1F1A14]">
                {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#5E5448] hover:text-[#1F1A14] hover:bg-[#FAF5EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-[#5E5448] leading-relaxed max-h-[60vh] overflow-y-auto pr-1">
              {legalModal === 'privacy' ? (
                <>
                  <p>
                    CLOVER stores companions, knowledge base collections, browser profiles, and credentials in your configured local or backend workspace.
                  </p>
                  <p>
                    When you connect external AI providers (such as OpenAI, Google Gemini, Anthropic Claude, or Groq) or third-party integrations (such as Gmail or Google Drive), requests are sent directly using the API keys or OAuth credentials you authorize.
                  </p>
                  <p>
                    You can run Ollama for local inference and revoke connected integrations or delete your local data at any time.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    CLOVER is provided as open-source software &ldquo;as is&rdquo; without warranties of any kind.
                  </p>
                  <p>
                    You are responsible for the actions you approve, the websites you automate, and compliance with the terms of any third-party AI model providers or connected services you configure.
                  </p>
                  <p>
                    Always review consequential actions—such as sending emails, submitting forms, or executing code—before confirming approval prompts.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </footer>
  )
}
