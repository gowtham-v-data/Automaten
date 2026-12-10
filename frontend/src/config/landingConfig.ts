export interface PlatformDownload {
  id: 'windows' | 'macos'
  name: string
  available: boolean
  version: string
  requirements: string
  downloadUrl: string
  fileName?: string
  note?: string
}

export const LANDING_CONFIG = {
  brandName: 'AUTOMATEN',
  tagline: 'Your Browser. Your AI. Your Rules.',
  version: 'v0.1.14',
  githubUrl: 'https://github.com/gowtham-v-data/Automaten',
  releasesUrl: 'https://github.com/gowtham-v-data/Automaten/releases/latest',
  contactEmail: 'support@automaten.app',
  platforms: [
    {
      id: 'windows',
      name: 'Windows',
      available: true,
      version: 'v0.1.14 (0.1.5)',
      requirements: 'Windows 10 / 11 (64-bit) • 4 GB RAM • 300 MB free space',
      downloadUrl: 'https://github.com/gowtham-v-data/Automaten/releases/download/v0.1.14/Automaten.Setup.0.1.5.exe',
      fileName: 'Automaten.Setup.0.1.5.exe',
      note: 'Includes full Chromium tabs, local coding sandbox, and desktop automation.',
    },
    {
      id: 'macos',
      name: 'macOS',
      available: false,
      version: 'Coming Soon',
      requirements: 'macOS 13+ (Apple Silicon & Intel) — Planned',
      downloadUrl: '',
      note: 'macOS build is not published yet. Join the waitlist below to get notified.',
    },
  ] as PlatformDownload[],
}

export const IMPLEMENTED_INTEGRATIONS = [
  { name: 'Gmail', status: 'Implemented', desc: 'List, read, search, and draft emails with approval gates.' },
  { name: 'Google Calendar', status: 'Implemented', desc: 'View events, suggest meeting times, and create events.' },
  { name: 'Google Drive', status: 'Implemented', desc: 'Search files and pull context into your workspace.' },
  { name: 'Google Sheets', status: 'Implemented', desc: 'Read and update spreadsheet cells & ranges.' },
  { name: 'Slack', status: 'Implemented', desc: 'Send channel updates and read workspace threads.' },
  { name: 'GitHub', status: 'Implemented (MCP)', desc: 'List repos, search code, and create repositories via GitHub MCP.' },
  { name: 'n8n', status: 'Implemented', desc: 'Trigger outbound automation webhooks.' },
  { name: 'External MCP & APIs', status: 'Implemented', desc: 'Connect any HTTP or stdio MCP server with natural-language routing.' },
  { name: 'Notion', status: 'Planned / via MCP', desc: 'Connectable via Notion MCP server; native OAuth integration planned.' },
]

export const MODEL_PROVIDERS = [
  { name: 'OpenAI', detail: 'GPT-4o / GPT-4.1 via API key', status: 'Implemented' },
  { name: 'Gemini', detail: 'Google Gemini models via API key', status: 'Implemented' },
  { name: 'Claude', detail: 'Anthropic Claude models via API key', status: 'Implemented' },
  { name: 'Ollama', detail: 'Local private models (Llama 3.2, Qwen, Mistral)', status: 'Implemented' },
  { name: 'Groq & OpenRouter', detail: 'Fast inference & OpenAI-compatible endpoints', status: 'Implemented' },
]
