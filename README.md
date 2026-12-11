# AUTOMATEN — Agentic AI Browser
**Project Name:** AUTOMATEN  
**Project Type:** Agentic AI Browser / Autonomous AI Workspace  
**Current Release Track:** `v0.1.21` (Desktop) / Backend `0.2.0`  
**Repository:** https://github.com/gowtham-v-data/Automaten  
**Live Website:** https://automaten-browser.web.app  

---

## Executive Summary

**AUTOMATEN** is an agentic desktop web browser and autonomous AI workspace built to unify traditional web browsing with multi-agent task execution, customizable AI companions, retrieval-augmented knowledge management (RAG), workflow automation, self-healing error recovery, voice control, and an integrated Python/HTML coding sandbox.

Unlike conventional browsers that passively render web pages and leave manual clicking, copy-pasting, and tab-switching to the user, AUTOMATEN embeds an AI orchestration layer (`FastAPI` + `LangGraph`) directly alongside a `Chromium`-powered desktop shell (`Electron` + `React` + `TypeScript`). Users can browse normally with multi-tab profiles, bookmarks, history, and extensions, or delegate multi-step research, form interaction, coding, and recurring routines to specialized AI companions with explicit human-in-the-loop approval gates.

### Implementation Status Legend
Every capability in this document is classified honestly using the following labels:
- **Implemented:** Built and present in the current codebase.
- **Partially Implemented:** Core UI/API exists, with limited scope, mock/fallback behavior, or platform-specific constraints.
- **Planned:** Designed in architecture or UI roadmap, not yet shipped as production functionality.
- **Proposed:** Recommended future enhancement for scale or enterprise readiness.
- **To be confirmed:** External runtime/environment detail not verifiable from repository source alone.

---

## Chapter 1: Introduction

### 1.1 Project Title
**AUTOMATEN — Agentic AI Browser and Autonomous AI Workspace**

### 1.2 Abstract
Modern knowledge workers spend substantial time switching between web browsers, chatbots, code editors, note-taking tools, and automation platforms. Traditional browsers lack native task memory, structured multi-step planning, and cross-tool orchestration. AUTOMATEN addresses this gap by combining an Electron/Chromium desktop browser with a FastAPI AI backend, SQLite + FTS5 hybrid RAG storage, LangGraph multi-agent orchestration, Model Context Protocol (MCP) tool routing, scheduled routines, and a sandboxed coding workspace. The system supports cloud LLM providers (OpenAI, Google Gemini, Anthropic Claude, Groq, OpenRouter) as well as local inference via Ollama, while enforcing human approval before consequential actions.

### 1.3 Introduction
Web browsers have evolved from static document viewers into the primary operating environment for research, software development, communication, and enterprise SaaS workflows. Yet the browser itself remains largely passive. AUTOMATEN reimagines the browser as an active, context-aware workspace where AI companions can inspect live page context, synthesize findings into persistent knowledge bases, execute sandboxed code, and coordinate multi-agent workflows.

### 1.4 Background and Motivation
- **Context Fragmentation:** Users copy text from documentation or SaaS tabs into external AI chat windows repeatedly, losing provenance and page context.
- **Repetitive Web Workflows:** Routine tasks such as summarizing unread emails, checking research updates, or extracting structured tables require manual repetition.
- **Lack of Unified Memory:** Standard chatbots do not automatically index studied web pages into a structured, queryable knowledge base with source citations.
- **Need for Safe Autonomy:** Fully autonomous web agents risk unintended submissions or destructive writes unless governed by transparent execution plans and explicit human approval.

### 1.5 Problem Statement
How can we design and implement a desktop-first agentic web browser that integrates real Chromium browsing with multi-agent AI orchestration, persistent RAG memory, external tool integrations, and a coding sandbox—while keeping user credentials secure, preventing unapproved consequential actions, and supporting both cloud and local AI models?

### 1.6 Proposed Solution
AUTOMATEN solves this through a **three-tier hybrid architecture**:
1. **Electron Desktop Shell (`desktop/`):** Manages native `BrowserWindow` frames, `WebContentsView` browser tabs, isolated sessions, bookmarks, history, downloads, saved passwords, extensions, and DOM context extraction/action execution.
2. **React + TypeScript Workspace UI (`frontend/`):** Provides a responsive Front-style workspace (`#F4F4F6` frame, `#FFFFFF` rounded browser card, `#635BFF` primary accent) housing tabs, address bar, AI assistant, companions, routines, coding sandbox, RAG manager, and interactive 10-animal Toy Buddy feedback. Also builds as a standalone web landing/workspace bundle (`dist-web/`).
3. **FastAPI Agent & Knowledge Backend (`backend/`):** Orchestrates chat completions, LangGraph multi-agent DAG execution, SQLite + FTS5/vector RAG retrieval, self-healing error diagnosis, cron/event routines, MCP server discovery, and isolated Python sandbox execution.

### 1.7 Project Objectives
- Deliver a Chromium-based desktop browser supporting multi-tab navigation, profiles, bookmarks, history, downloads, passwords, and unpacked extensions (**Implemented**).
- Enable customizable AI companions with per-companion instructions, memory, files, and skills (**Implemented**).
- Implement autonomous browser task planning and DOM-level execution with human approval gates (**Implemented** in Desktop).
- Provide hybrid FTS5 + vector RAG knowledge bases with citations and abstention (**Implemented**).
- Support multi-agent orchestration, self-healing workflow diagnostics, voice commands, and an integrated Python/HTML coding sandbox (**Implemented** / **Partially Implemented**).
- Offer multi-provider LLM routing including local Ollama support (**Implemented**).

### 1.8 Scope of the Project
- **In Scope:** Windows desktop application (`Automaten.Setup.x.y.z.exe`), web product landing & documentation site (`https://automaten-browser.web.app`), local/cloud FastAPI backend, SQLite persistence, and REST/IPC APIs.
- **Out of Scope (Current Release):** Native macOS `.dmg` / Linux `.AppImage` builds (**Planned**), mobile native iOS/Android apps (**Proposed**), and building a custom web-scale search crawler index (**Out of scope** — uses Google/Bing/DuckDuckGo/Yahoo).

### 1.9 Target Users
- **Software Developers & Students:** Studying documentation, importing snippets into the Coding Sandbox, and saving learning summaries to Knowledge Bases.
- **Researchers & Analysts:** Conducting multi-source web research, extracting structured comparisons, and generating cited Markdown reports.
- **Operations & Productivity Users:** Automating repetitive web tasks, scheduling daily routines, and managing Gmail/Calendar/Drive/Slack/GitHub MCP tools.

### 1.10 Expected Outcomes
- Reduced context switching between browser tabs, AI chat, and code execution.
- Reproducible, inspectable multi-step agent runs with audit logs.
- Persistent personal knowledge base across browsing sessions.

---

## Chapter 2: Existing System and Proposed System

### 2.1 Existing Browser Limitations
Conventional browsers (Google Chrome, Microsoft Edge, Mozilla Firefox) excel at rendering web standards and managing tabs, extensions, and bookmarks. However, they are built around manual human navigation:
- No native multi-agent task planner or DOM-action runner.
- No built-in RAG pipeline that persists studied web pages with citations.
- No integrated Python execution sandbox tied directly to the active webpage.
- Limited or vendor-locked AI sidebars without customizable companion personas, local Ollama switching, or arbitrary MCP server support.

### 2.2 Traditional Browsing vs. Agentic Browsing

| Dimension | Traditional Browsing | Agentic Browsing (AUTOMATEN) |
| :--- | :--- | :--- |
| **Primary Interaction** | Manual clicks, typing, tab-switching | Natural language delegation + direct browsing |
| **Page Context** | Ephemeral; user copy-pastes manually | Indexed DOM & text context passed to AI/RAG |
| **Memory** | Browsing history & bookmarks only | Companion memory + SQLite FTS5/vector RAG KB |
| **Workflows** | Manual repetition | Multi-step agent plans + scheduled routines |
| **Coding & Learning** | External IDE required | Built-in Coding Sandbox + `From Page` import |
| **Safety** | Browser sandbox only | Browser isolation + human approval gates + audit logs |

### 2.3 Existing System Disadvantages
1. High cognitive load when synthesizing information across 10–30 open tabs.
2. Repetition of system instructions across disconnected AI tools.
3. Inability to schedule background web/app automations natively inside the browser.

### 2.4 Proposed System Architecture
AUTOMATEN retains full Chromium compatibility via Electron `WebContentsView` while adding a structured workspace rail, right-side AI/tool drawer, and FastAPI backend. All agent actions on live pages go through an IPC bridge (`desktop/main/ipc-handlers.ts` -> `desktop/main/tab-manager.ts`) that caps interactive element indexing and requires explicit approval for sensitive actions.

### 2.5 Advantages of AUTOMATEN
- **Unified Workspace:** Browsing, AI chat, companions, coding sandbox, RAG, and routines live in one interface.
- **Model Independence:** Switch between OpenAI, Gemini, Claude, Groq, OpenRouter, or local Ollama models.
- **Transparency & Control:** Inspectable execution steps, self-healing logs, MCP tool call logs, and human-in-the-loop approvals.

### 2.6 Comparative Analysis

| Capability | Chrome / Edge | Standalone AI Chatbot | AUTOMATEN |
| :--- | :--- | :--- | :--- |
| **Full Web Rendering** | Yes (Chromium) | No | Yes (Electron Chromium — **Implemented**) |
| **Custom AI Companions** | No | Limited (GPTs/Gems) | Yes, with memory/files/skills (**Implemented**) |
| **DOM Action Execution** | Extensions only | No | Native IPC agent runner (**Implemented** in Desktop) |
| **Local LLM (Ollama)** | No | External tools | Built-in provider (**Implemented**) |
| **Integrated Coding Sandbox** | DevTools only | Artifacts/Canvas | Python/HTML sandbox + `From Page` (**Implemented**) |

---

## Chapter 3: System Requirements

### 3.1 Functional Requirements
- **FR-01:** The browser shall support creating, switching, pinning, and closing multiple tabs and windows (**Implemented**).
- **FR-02:** The browser shall manage bookmarks, browsing history, downloads, profiles, saved passwords, and unpacked extensions (**Implemented**).
- **FR-03:** Users shall create, configure, duplicate, archive, and delete AI companions with custom instructions, memory, and attached files (**Implemented**).
- **FR-04:** Users shall submit natural-language tasks for autonomous multi-step execution with pause/cancel/approval controls (**Implemented** in Desktop).
- **FR-05:** The RAG engine shall ingest PDF, DOCX, TXT, MD, code files, and webpage summaries, and return cited answers or abstain when evidence is insufficient (**Implemented**).
- **FR-06:** Users shall write, save, run (`python` / `pytest` / `unittest`), preview (`HTML`), and AI-assist code in the Coding Sandbox (**Implemented**).
- **FR-07:** Users shall register HTTP/stdio MCP servers, discover tools, and query them in natural language (**Implemented**).
- **FR-08:** Users shall schedule cron, daily, hourly, and event-triggered routines (**Implemented**).
- **FR-09:** Users shall authenticate via email/password or Google OAuth (**Implemented**).

### 3.2 Non-Functional Requirements
- **NFR-01 (Responsiveness):** UI shell must remain responsive across desktop (`1280x800+`), tablet, and mobile viewports (`< 768px`) using collapsible drawers (**Implemented**).
- **NFR-02 (Security):** Passwords must be hashed using PBKDF2-HMAC-SHA256 (`120,000` iterations); sandboxed Python runs with `-I` isolated mode and a 10-second timeout (**Implemented**).
- **NFR-03 (Maintainability):** Strict TypeScript (`tsc --noEmit`) for Electron main, preload, and React renderer, plus automated `pytest` backend tests (**Implemented**).
- **NFR-04 (Reliability):** Transient workflow failures must be logged and diagnosed by the self-healing engine (**Implemented**).

### 3.3 Hardware Requirements
- **Minimum (Desktop):** 64-bit x86_64 processor, 4 GB RAM, 300 MB free disk space (for Windows installer & runtime), internet connection for web browsing and cloud LLMs.
- **Recommended (with Local Ollama Models):** 8–16 GB RAM (or GPU VRAM for larger local models), SSD storage.

### 3.4 Software Requirements
- **End User:** Windows 10 or Windows 11 (64-bit) for the Desktop `.exe` installer; any modern browser for the web portal (`https://automaten-browser.web.app`).
- **Developer:** Node.js `20+`, npm, Python `3.11+` (`3.13` verified locally), Git.

### 3.5 Development Environment
- **IDE / Tooling:** TypeScript `5.5`, `electron-vite 2.3`, `vite 5.4`, `electron-builder 25.0`, `tailwindcss 3.4`, `pytest 8.3`.

### 3.6 Dependencies and Tools
- **Backend (`backend/requirements.txt`):** `fastapi>=0.115.0`, `uvicorn>=0.34.0`, `pydantic>=2.10.0`, `httpx>=0.28.0`, `langgraph>=0.2.0`, `numpy>=2.0.0`, `pypdf>=5.0.0`, `python-docx>=1.1.0`, `python-multipart>=0.0.9`.
- **Frontend/Desktop (`package.json`):** `electron ^33.0.0`, `react ^18.3.0`, `react-dom ^18.3.0`, `zustand ^4.5.0`, `lucide-react ^0.400.0`, `clsx ^2.1.0`, `better-sqlite3 ^11.0.0`.

---

## Chapter 4: System Architecture

AUTOMATEN uses a **decoupled multi-process architecture** on Desktop (Electron Main + Preload + React Renderer + Python FastAPI Sidecar) and a **web client-server architecture** for the web landing/portal build.

```mermaid
flowchart TD
    User["User (Desktop or Web Browser)"] --> UI["React + TypeScript UI (Zustand Stores)"]
    UI -->|Electron IPC Bridge| Main["Electron Main Process (desktop/main)"]
    Main --> Tabs["TabManager & WebContentsView (Chromium)"]
    Main --> LocalDB["Desktop SQLite (better-sqlite3)"]
    UI -->|HTTP / REST JSON| API["FastAPI Backend (:8000 / Render)"]
    API --> Auth["Auth & Session Manager"]
    API --> Orch["LangGraph Multi-Agent Orchestrator"]
    API --> Agents["Agent Runner & Self-Healing Engine"]
    API --> RAG["Hybrid RAG Pipeline (FTS5 + Vector)"]
    API --> Sandbox["Isolated Python Coding Sandbox"]
    API --> MCP["MCP Client (HTTP / stdio)"]
    API --> Routines["Background Routine Scheduler"]
    API --> DB["Backend SQLite Database"]
    Orch --> LLM["LLM Providers (OpenAI, Gemini, Claude, Groq, OpenRouter, Ollama)"]
```

### 4.1 Architectural Layers
1. **Browser Interface & Shell (`frontend/src/App.tsx`, `TitleBar.tsx`, `TabBar.tsx`, `Sidebar.tsx`):** Renders the Front-style workspace shell, left navigation rail, rounded browser card, and right tool drawer.
2. **Browser Engine & Navigation (`desktop/main/window-manager.ts`, `tab-manager.ts`):** Hosts real Chromium `WebContentsView` instances, manages back/forward history (`navigationHistory`), zoom, find-in-page, bookmarks, profiles, and downloads.
3. **AI Orchestration Layer (`backend/agents/`, `backend/orchestration/`):** Coordinates single-agent chat, autonomous DOM task planning, and LangGraph multi-agent DAG execution.
4. **Agent Execution & Self-Healing (`backend/api/v1/tasks.py`, `self_healing.py`):** Translates goals into step records (`tasks`, `task_steps`), enforces approval gates, logs failures (`workflow_errors`), and triggers AI diagnosis (`ai_diagnoses`) and recovery (`recovery_attempts`).
5. **RAG & Knowledge Base (`backend/api/v1/rag.py`):** Parses PDF/DOCX/text, chunks content, indexes into SQLite FTS5 (`chunks_fts`) and vector embeddings (`document_chunks`), and logs retrieval citations (`retrieval_logs`).
6. **Voice Interaction Layer (`frontend/src/components/VoiceControlButton.tsx`, `backend/api/v1/voice.py`):** Captures speech/commands and routes navigation or task intents.
7. **Coding Workspace (`frontend/src/components/CodingPanel.tsx`, `backend/coding/sandbox.py`):** Manages sandboxed files, runs isolated Python (`-I` flag, 10s timeout) or `pytest`/`unittest`, previews HTML, and connects to `/coding/assist`.
8. **Database & Storage:** Dual SQLite persistence — Electron `better-sqlite3` (`desktop/main/database.ts`) for local browser state and Python `sqlite3` (`backend/database.py`) for AI/workspace state.
9. **External Integrations & MCP (`backend/api/v1/integrations.py`, `mcp.py`):** Connects Gmail, Google Calendar, Google Drive, Google Sheets, Slack, n8n webhooks, and external HTTP/stdio MCP servers.

### 4.2 Component Interaction Diagram

```mermaid
flowchart LR
    subgraph Renderer["React Renderer (frontend/src)"]
        AppShell["App.tsx Workspace"]
        Stores["Zustand Stores (tab, ai, companion, ui)"]
        Panels["Feature Panels (AI, Coding, RAG, MCP, Routines)"]
    end

    subgraph ElectronMain["Electron Main (desktop/main)"]
        IPC["ipc-handlers.ts"]
        TabMgr["tab-manager.ts"]
        WinMgr["window-manager.ts"]
    end

    subgraph FastAPI["FastAPI Backend (backend/)"]
        Routers["API v1 Routers (19 modules)"]
        Scheduler["Routines Scheduler"]
        SQLite["SQLite + FTS5"]
    end

    AppShell --> Stores --> Panels
    Panels -->|window.orbit.*| IPC --> TabMgr
    IPC --> WinMgr
    Panels -->|fetch /api/v1/*| Routers --> SQLite
    Scheduler --> Routers
```

---

## Chapter 5: Core Modules

### 5.1 Intelligent AI Browser
- **Status:** **Implemented** (Desktop); **Partially Implemented** (Web uses `WebReaderView` fallback due to browser `iframe` restrictions).
- **Purpose:** Full Chromium browsing with tabs, bookmarks, history, downloads, profiles, saved passwords, and unpacked extensions.
- **Internal Workflow:** `TabBar` and `AddressBar` dispatch actions through `tabStore` -> `window.orbit.tabs.*` -> `TabManager` -> `WebContentsView`.
- **Input / Output:** URL or search query -> Rendered webpage + extracted DOM/text context.
- **Technologies:** Electron `WebContentsView`, React, Zustand, `better-sqlite3`.
- **Dependencies:** Electron 33, Chromium.
- **Error Handling:** Invalid URLs fall back to the configured search engine (`Google`, `Bing`, `DuckDuckGo`, `Yahoo`); renderer resize observers keep `contentBounds` synced.
- **Security Considerations:** `contextIsolation: true`, `nodeIntegration: false`, isolated session partitions per profile.

### 5.2 AI Personal Assistant
- **Status:** **Implemented**.
- **Purpose:** Context-aware chat assistant inside the right drawer (`AIAssistantPanel.tsx`) with interactive 10-animal Toy Buddy state feedback.
- **Internal Workflow:** Collects active tab context (`window.orbit.page.getContext()`) and user prompt -> `POST /api/v1/chat` -> persists in `chat_messages` -> streams/returns Markdown reply.
- **Input / Output:** Prompt + optional page URL/title -> Markdown response + mood signal.
- **Technologies:** FastAPI, `httpx`, configured LLM provider, `MarkdownContent`.
- **Error Handling:** Returns `503` with actionable setup message if no default model config exists.
- **Security Considerations:** System prompts isolate page context from trusted instructions.

### 5.3 Autonomous AI Agents (Companions & Browser Tasks)
- **Status:** **Implemented** (Desktop DOM execution); **Partially Implemented** (Web mode cannot automate external origins).
- **Purpose:** Create custom role-based AI companions and run autonomous multi-step browser tasks.
- **Internal Workflow:** Companion metadata stored in `agents`, `agent_memory`, `companion_files`. Browser tasks index up to 50 interactive DOM controls, generate a plan (`tasks`, `task_steps`), and pause on `requires_approval = 1`.
- **Input / Output:** Task instruction -> Planned steps, DOM actions (`click`, `type`, `scroll`, `navigate`), completion summary.
- **Technologies:** FastAPI, Electron IPC DOM bridge, SQLite.
- **Error Handling:** Step-level `status` tracking (`pending`, `running`, `waiting_approval`, `failed`, `completed`) + user cancel.
- **Security Considerations:** Explicit human approval before sensitive form submissions or writes.

### 5.4 Agent-to-Agent Communication
- **Status:** **Implemented** (Multi-Agent Orchestrator).
- **Purpose:** Coordinate specialized agent roles (Planner, Research, Browser, Data Analysis, Verification, Reporting) on complex goals.
- **Internal Workflow:** `orchestration_runs` stores the goal; `orchestration_steps` tracks DAG dependencies (`depends_on`); `a2a_messages` records inter-agent payloads and priorities.
- **Input / Output:** High-level goal -> Dependency DAG + A2A message log + final compiled report.
- **Technologies:** `langgraph`, FastAPI, SQLite.
- **Error Handling:** Step failure flags recorded in `orchestration_steps.error` and surfaced in `MultiAgentPanel.tsx`.
- **Security Considerations:** Agents operate within backend-defined roles without arbitrary shell access.

### 5.5 Workflow Automation (Routines)
- **Status:** **Implemented**.
- **Purpose:** Run recurring tasks on cron expressions, daily/hourly intervals, or app/email triggers.
- **Internal Workflow:** `backend/routines/scheduler.py` evaluates active `routines`, triggers execution, and logs outcomes in `routine_runs`.
- **Input / Output:** Schedule config + prompt/workflow -> Background run logs and timestamps.
- **Technologies:** Python `asyncio` scheduler, FastAPI, SQLite.
- **Error Handling:** Failed routine runs record error details in `routine_runs` without crashing the scheduler loop.
- **Security Considerations:** Routines inherit configured backend permissions.

### 5.6 Self-Healing Workflows
- **Status:** **Implemented**.
- **Purpose:** Detect workflow errors, diagnose root causes via AI, attempt safe recovery, and maintain an audit trail.
- **Internal Workflow:** Errors logged to `workflow_errors` -> AI generates `ai_diagnoses` -> recovery strategies executed and tracked in `recovery_attempts`.
- **Input / Output:** Failed step / error trace -> Diagnosis + recovery attempt status.
- **Technologies:** FastAPI (`self_healing.py`), LLM completion client, SQLite.
- **Error Handling:** Bounded recovery retries prevent infinite loops.
- **Security Considerations:** Audit trail persisted in `audit_logs`.

### 5.7 Advanced RAG and Knowledge Base
- **Status:** **Implemented**.
- **Purpose:** Ingest documents and studied web pages into searchable collections with grounded citations and abstention.
- **Internal Workflow:** Upload (`python-multipart`) -> extract text (`pypdf`, `python-docx`, UTF-8) -> chunk -> embed & index into `document_chunks` + `chunks_fts` (SQLite FTS5) -> hybrid retrieval + reranking -> log in `retrieval_logs`.
- **Input / Output:** Files / URL summaries + query -> Ranked chunks + cited answer (or abstention when score is below threshold).
- **Technologies:** SQLite FTS5, `numpy`, `pypdf`, `python-docx`, FastAPI.
- **Error Handling:** Unsupported file types or empty extractions return `400` validation errors.
- **Security Considerations:** `knowledge_bases.access_scope` supports per-collection access boundaries.

### 5.8 Voice-Controlled Browser
- **Status:** **Implemented** (Intent routing & UI trigger); **Partially Implemented** (Browser SpeechRecognition API availability depends on host OS/Electron permissions).
- **Purpose:** Trigger website navigation or AI research tasks using spoken commands.
- **Internal Workflow:** `VoiceControlButton.tsx` sends transcript to `POST /api/v1/voice/...` -> backend classifies navigation vs. task intent (`test_voice_go_to_the_youtube` verified).
- **Input / Output:** Spoken/text command -> Target URL navigation or AI task trigger.
- **Technologies:** Web Speech API / React, FastAPI `voice.py`.
- **Error Handling:** Graceful fallback to text input when microphone permission is unavailable.
- **Security Considerations:** Microphone access controlled by browser permission prompts.

### 5.9 Autonomous Coding Environment (Coding Sandbox)
- **Status:** **Implemented**.
- **Purpose:** Write, save, run, test, preview, and AI-debug code alongside browser tabs.
- **Internal Workflow:** `CodingPanel.tsx` reads/writes files via `/api/v1/coding/files`, executes Python (`-I` isolated mode, 10s timeout) or `pytest`/`unittest` via `/api/v1/coding/run`, imports page snippets via `/api/v1/coding/assist`, and opens HTML previews in new tabs.
- **Input / Output:** Source code + task prompt -> `stdout`, `stderr`, `exit_code`, AI code/explanation.
- **Technologies:** Python `subprocess` (`-I`), `unittest`/`pytest`, React, FastAPI.
- **Error Handling:** Path traversal blocked by `resolve_sandbox_path`; timeouts caught at 10 seconds; `unittest` fallback when `pytest` is absent.
- **Security Considerations:** Isolated Python `-I` execution inside dedicated sandbox directory.

### 5.10 Local AI Model Support
- **Status:** **Implemented**.
- **Purpose:** Run open-weights models locally for privacy and zero per-token API cost.
- **Internal Workflow:** Model configs stored in `model_configs` (`provider = 'ollama'`, endpoint `http://localhost:11434`); `backend/model_providers/client.py` routes requests to local Ollama or cloud APIs.
- **Input / Output:** Prompt + model config -> Local or cloud completion response.
- **Technologies:** Ollama REST API, `httpx`.
- **Error Handling:** Clear connection error if local Ollama daemon is not running.
- **Security Considerations:** Local Ollama keeps prompts on the user's machine.

### 5.11 Email and Calendar Management
- **Status:** **Implemented** (Integration endpoints & OAuth/credential flow); **Partially Implemented** (Requires user-configured Google OAuth credentials).
- **Purpose:** Read, search, and draft Gmail messages; view and create Google Calendar events; access Drive, Sheets, Slack, and n8n.
- **Internal Workflow:** Connections stored in `integrations`, `integration_connections`, `integration_permissions`, `integration_events`.
- **Input / Output:** Integration action + parameters -> Structured email/calendar/drive data or drafted action.
- **Technologies:** FastAPI `integrations.py`, `httpx`, OAuth2.
- **Error Handling:** Missing tokens return explicit configuration prompts.
- **Security Considerations:** Scoped per-integration permissions and approval gates before sending.

### 5.12 Agent Marketplace
- **Status:** **Implemented** (Backend catalog, versioning, reviews, and install tracking); **Partially Implemented** (Uses local/seeded catalog rather than a public third-party store).
- **Purpose:** Browse, install, rate, and manage reusable agent templates.
- **Internal Workflow:** Backed by `marketplace_agents`, `marketplace_versions`, `marketplace_reviews`, `agent_installations`.
- **Input / Output:** Search/install request -> Installed companion configuration.
- **Technologies:** FastAPI `marketplace.py`, SQLite.
- **Error Handling:** Duplicate installs or invalid IDs handled cleanly with HTTP status codes.
- **Security Considerations:** Installed agents inherit workspace permission boundaries.

### 5.13 Multi-User Collaboration
- **Status:** **Partially Implemented** (Backend workspace, member, shared resource, and activity tables implemented; real-time multi-user sync **Planned**).
- **Purpose:** Share companions, resources, and activity logs across team workspaces.
- **Internal Workflow:** Backed by `workspaces`, `workspace_members`, `shared_resources`, `workspace_activity`.
- **Input / Output:** Workspace/share actions -> Member list and activity feed.
- **Technologies:** FastAPI `collaboration.py`, SQLite.
- **Error Handling:** Role/membership checks on workspace operations.
- **Security Considerations:** Resource sharing scoped by `workspace_id`.

### 5.14 Autonomous Research and Report Generation
- **Status:** **Implemented**.
- **Purpose:** Conduct multi-step web research, track metrics, and export structured Markdown reports.
- **Internal Workflow:** `research.py` coordinates research runs, stores outputs in `research_reports`, and provides export/backup endpoints.
- **Input / Output:** Research topic -> Cited Markdown report + exportable artifact.
- **Technologies:** FastAPI `research.py`, `langgraph`, SQLite.
- **Error Handling:** Partial results preserved if individual sources fail.
- **Security Considerations:** Read-only web extraction separated from write actions.

### 5.15 User Authentication and Security
- **Status:** **Implemented**.
- **Purpose:** Authenticate users via email/password or Google OAuth and manage active sessions.
- **Internal Workflow:** `/api/v1/auth/signup`, `/login`, `/google`, `/me` verify credentials (`PBKDF2-HMAC-SHA256`, `120,000` rounds, or Google `tokeninfo`/`userinfo`), issue 30-day session tokens in `user_sessions`, and return sanitized user profiles. Desktop Google OAuth opens `accounts.google.com` directly via `ipc-handlers.ts`.
- **Input / Output:** Credentials or Google token -> Bearer session token + user object.
- **Technologies:** Python `hashlib`/`hmac`/`secrets`, Google OAuth 2.0, Electron `BrowserWindow`.
- **Error Handling:** Explicit `400`/`401`/`409` responses for invalid inputs, bad passwords, or duplicate emails.
- **Security Considerations:** `password_hash` is stripped before returning any user object.

### 5.16 Settings and Personalization
- **Status:** **Implemented**.
- **Purpose:** Configure search engine (`Google`, `Bing`, `DuckDuckGo`, `Yahoo`), homepage, new tab behavior, bookmarks bar, zoom, profiles, AI model keys, and 10-animal Toy Buddy selection.
- **Internal Workflow:** Browser settings persist in Electron `settings-store.ts` / `localStorage` (web); AI model configs persist in backend `model_configs`.
- **Input / Output:** Setting updates -> Immediate UI and navigation behavior updates.
- **Technologies:** Zustand (`settingsStore`), Electron IPC, React.
- **Error Handling:** Safe defaults applied if stored settings are missing or corrupt.
- **Security Considerations:** API keys masked in UI inputs.

---

## Chapter 6: Technology Stack

The table below strictly separates **Confirmed Implemented** technologies from **Recommended / Planned** options.

| Category | Confirmed Implemented | Recommended / Planned |
| :--- | :--- | :--- |
| **Desktop Shell** | Electron `^33.0.0`, `electron-vite ^2.3.0`, `electron-builder ^25.0.0` | Auto-updater server (macOS/Linux targets) |
| **Frontend UI** | React `^18.3.0`, TypeScript `^5.5.0`, Tailwind CSS `^3.4.0`, Zustand `^4.5.0`, `lucide-react` | Code-splitting dynamic imports to reduce main bundle size |
| **Backend API** | Python `3.11+`, FastAPI `>=0.115.0`, Uvicorn `>=0.34.0`, Pydantic `>=2.10.0`, `httpx` | Gunicorn/multi-worker production scaling |
| **Agent Orchestration** | `langgraph >=0.2.0`, custom DAG & A2A message engine | Distributed task queue (Celery / Temporal) for high concurrency |
| **LLM Providers** | OpenAI, Google Gemini, Anthropic Claude, Groq, OpenRouter, Ollama (local) | Enterprise Azure OpenAI / AWS Bedrock adapters |
| **RAG & Vector Search** | SQLite FTS5 (`chunks_fts`), `numpy` vector similarity, `pypdf`, `python-docx` | Dedicated vector DB (Qdrant / pgvector) for multi-million-chunk scale |
| **Databases** | SQLite (`sqlite3` in backend; `better-sqlite3` in Electron main) | PostgreSQL for multi-tenant cloud deployments |
| **Authentication** | PBKDF2-HMAC-SHA256 email/password, Google OAuth 2.0, Bearer `user_sessions` | Enterprise SAML / OIDC SSO |
| **Integrations & Tools** | Gmail, Google Calendar, Google Drive, Google Sheets, Slack, n8n, GitHub & custom MCP (HTTP/stdio) | Native Notion OAuth (currently via MCP) |
| **Hosting & CI/CD** | Firebase Hosting (`automaten-browser.web.app`), Render (`clover-37ii.onrender.com`), GitHub Actions (`.github/workflows/release.yml`) | Docker Compose / Kubernetes for self-hosted enterprise |
| **Testing** | `pytest` (`tests/test_orbit_backend.py`), TypeScript `tsc --noEmit`, Python `unittest` | Playwright E2E UI test suite |

---

## Chapter 7: Database Design

### 7.1 Database Architecture
AUTOMATEN separates persistence into two SQLite stores:
1. **Desktop Local Store (`desktop/main/database.ts` via `better-sqlite3`):** Stores browser tabs/sessions, bookmarks, history, downloads, profiles, saved passwords, and browser settings.
2. **Backend AI & Workspace Store (`backend/database.py` via `sqlite3`):** Comprises **44 relational tables** and **1 FTS5 virtual table** (`chunks_fts`) covering users, models, agents, tasks, orchestration, RAG, self-healing, integrations, marketplace, collaboration, routines, library, and audit logs.

> **Security Note:** No actual API keys, passwords, or OAuth secrets are included in this documentation. Passwords are stored exclusively as salted `PBKDF2-HMAC-SHA256` hashes (`password_hash`).

### 7.2 Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ user_sessions : has
    agents ||--o{ agent_conversations : owns
    agent_conversations ||--o{ agent_messages : contains
    agents ||--o{ agent_memory : stores
    agents ||--o{ companion_files : attaches
    tasks ||--o{ task_steps : breaks_into
    orchestration_runs ||--o{ orchestration_steps : executes
    orchestration_runs ||--o{ a2a_messages : exchanges
    knowledge_bases ||--o{ documents : contains
    documents ||--o{ document_chunks : splits_into
    knowledge_bases ||--o{ retrieval_logs : logs
    routines ||--o{ routine_runs : triggers
    workflow_errors ||--o{ ai_diagnoses : diagnosed_by
    workflow_errors ||--o{ recovery_attempts : recovered_by
    integrations ||--o{ integration_connections : connects
    workspaces ||--o{ workspace_members : includes
    workspaces ||--o{ shared_resources : shares
```

### 7.3 Core Table Inventory (`backend/database.py`)

| Domain | Verified Table Names | Purpose |
| :--- | :--- | :--- |
| **Auth & Users** | `users`, `user_sessions` | User identity, salted `password_hash`, OAuth provider, 30-day session tokens |
| **Models & Chat** | `model_configs`, `chat_messages` | LLM provider configurations, default model flag, browser chat history |
| **Tasks & Execution** | `tasks`, `task_steps` | Autonomous browser goals, step-by-step action payloads, approval flags |
| **AI Companions** | `agents`, `agent_conversations`, `agent_messages`, `agent_memory`, `companion_files`, `skills` | Custom companion personas, conversations, key-value memory, files, reusable skills |
| **Multi-Agent** | `orchestration_runs`, `orchestration_steps`, `a2a_messages` | LangGraph DAG steps (`depends_on`), inter-agent messages, final reports |
| **RAG Knowledge Base** | `knowledge_bases`, `documents`, `document_chunks`, `chunks_fts`, `retrieval_logs` | Collections, versioned docs, embeddings, FTS5 full-text index, citation logs |
| **Self-Healing** | `workflow_errors`, `ai_diagnoses`, `recovery_attempts`, `audit_logs` | Failure capture, AI root-cause diagnosis, recovery history, system audit trail |
| **Integrations & MCP** | `integrations`, `integration_connections`, `integration_permissions`, `integration_events`, `mcp_servers`, `mcp_tool_logs` | External OAuth/webhook connections, permissions, HTTP/stdio MCP servers & call logs |
| **Marketplace & Collab** | `marketplace_agents`, `marketplace_versions`, `marketplace_reviews`, `agent_installations`, `workspaces`, `workspace_members`, `shared_resources`, `workspace_activity` | Agent catalog, versioning, reviews, installs, team workspaces |
| **Routines & Library** | `routines`, `routine_runs`, `library_files`, `projects`, `project_tasks`, `meeting_resources`, `use_cases`, `research_reports` | Scheduled automations, stored files, projects, meeting notes, research outputs |

---

## Chapter 8: Workflow and Execution

### 8.1 Autonomous Browser Task & Human Approval Workflow

```mermaid
flowchart TD
    Start["User submits browser task"] --> Plan["Backend creates execution plan (tasks + task_steps)"]
    Plan --> Index["Desktop TabManager indexes up to 50 DOM controls"]
    Index --> Step["Execute next planned action"]
    Step --> Sensitive{"Consequential action? (submit / write / send)"}
    Sensitive -->|Yes| Gate["Pause run & request Human Approval"]
    Gate -->|Approved| Exec["Execute action in WebContentsView"]
    Gate -->|Cancelled| Stop["Mark task cancelled"]
    Sensitive -->|No| Exec
    Exec --> Check{"Action succeeded?"}
    Check -->|No| Heal["Log to workflow_errors & run Self-Healing"]
    Heal --> Check
    Check -->|Yes| More{"More steps remaining?"}
    More -->|Yes| Step
    More -->|No| Done["Verify output & return summary"]
```

### 8.2 Multi-Agent Delegation & A2A Sequence

```mermaid
sequenceDiagram
    participant U as User
    participant API as FastAPI Orchestrator
    participant P as Planner Agent
    participant R as Research / Browser Agents
    participant V as Verification Agent
    participant Rep as Reporting Agent

    U->>API: Submit complex research goal
    API->>P: Decompose goal into dependency DAG
    P-->>API: Return orchestration_steps
    API->>R: Dispatch parallel research & browser tasks
    R-->>API: Return extracted facts & page snippets
    R->>V: Send A2A message for fact/citation check
    V-->>Rep: Verified claims & source list
    Rep-->>U: Deliver final Markdown report
```

### 8.3 Self-Healing Workflow Diagram

```mermaid
flowchart LR
    Err["Step / Selector Failure"] --> Log["Insert into workflow_errors"]
    Log --> Diag["AI Diagnoser inspects DOM & error trace"]
    Diag --> StoreDiag["Save ai_diagnoses"]
    StoreDiag --> Attempt["Execute safe recovery (refresh DOM / retry)"]
    Attempt --> LogRec["Save recovery_attempts & audit_logs"]
    LogRec --> Outcome{"Recovered?"}
    Outcome -->|Yes| Resume["Resume workflow"]
    Outcome -->|No| Report["Report failure cleanly to user"]
```

### 8.4 RAG Question-Answering Pipeline

```mermaid
flowchart LR
    Docs["PDF / DOCX / Webpage Summary"] --> Parse["Text Extraction & Chunking"]
    Parse --> Index["SQLite FTS5 (chunks_fts) + Vector Embeddings"]
    Query["User Query"] --> Hybrid["Hybrid Keyword + Vector Retrieval"]
    Index --> Hybrid
    Hybrid --> Rerank["Reranking & Score Threshold"]
    Rerank -->|Above Threshold| Cite["Generate Grounded Answer + Citations"]
    Rerank -->|Below Threshold| Abstain["Abstain & Log in retrieval_logs"]
```

### 8.5 Other Key Workflows (Summary)
- **Voice-Command Execution:** Microphone capture -> `/api/v1/voice` intent parser -> navigates tab (`go to youtube`) or triggers AI task.
- **AI Coding Assistance:** `CodingPanel` sends code + error + task (`generate`/`explain`/`debug`/`test_gen`) or active webpage context (`From Page`) -> `/api/v1/coding/assist` -> returns code block -> user applies & runs in isolated Python sandbox.

---

## Chapter 9: User Interface and User Experience

### 9.1 Brand Identity & Visual System
- **Product Name:** AUTOMATEN
- **Design Direction:** Calm, minimal, intelligent, distraction-free workspace.
- **Desktop App Workspace Palette (Implemented):**
  - Frame & Navigation Rails: `#F4F4F6` (cool pearl-gray)
  - Elevated Content Cards & Browser Viewport: `#FFFFFF` (crisp white with `#E4E4EA` hairline borders)
  - Primary Accent: `#635BFF` (indigo-violet) with `#EEECFF` active wash and `#4338CA` active text
  - Typography: `Poppins` (weights 300–700)
- **Public Website & Documentation Palette (Implemented):**
  - White (`#FFFFFF`) & Warm Sandal (`#FAF5EC`, `#E8DDD0`, `#C49B6C`, `#9C7448`) with smooth `IntersectionObserver` scroll transitions and the geometric `AutomatenWordmark`.

> **Note on Prompt Palette Specification:** Section 9 of the prompt mentions a palette of *"Soft blue, lavender, mint, white"*. In the current implementation, the Desktop App uses **pearl-gray (`#F4F4F6`), white (`#FFFFFF`), and indigo-lavender (`#635BFF` / `#EEECFF`)**, while the public website uses **white and warm sandal**. Soft blue/mint accents were intentionally removed per earlier user feedback avoiding green tones.

### 9.2 Key UI Surfaces
- **Landing Page & Multi-Page Site (`LandingPage.tsx`, `LandingDocsPage.tsx`):** Responsive pages for `/`, `/features`, `/companions`, `/docs`, `/security`, and `/download`.
- **Browser Homepage (`NewTabPage.tsx`):** Clean search input, `#635BFF` Automaten emblem, and 6 quick shortcuts.
- **Navigation & Tabs (`TabBar.tsx`, `AddressBar.tsx`, `TitleBar.tsx`):** Tab strip, pinned tabs, navigation controls, voice button, and profile switcher.
- **Workspace Layout (`App.tsx`):** Collapsible Left Workspace Rail (`Workspace`, `Tools`, `Browser`, `Settings`, `Sign In` / user avatar), Center Rounded Browser Card, Right Docked Tool Panel (`Sidebar.tsx`), and Far-Right Icon Rail.
- **Interactive Companion Feedback (`CloverBuddy.tsx`, `RoamingToyBuddy.tsx`):** 10 selectable Animal Toy Buddies (*Tiger, Lion, Elephant, Panda, Bear, Monkey, Fox, Hippo, Penguin, Bunny*) reacting to prompts and errors.
- **Dark Theme:** **Planned** (currently light workspace theme only).

---

## Chapter 10: Security and Privacy

- **Authentication & Authorization (**Implemented**):** Salted `PBKDF2-HMAC-SHA256` (`120,000` iterations) for local accounts; Google OAuth 2.0 via Google Identity Services (Web) and direct `accounts.google.com` Electron window (Desktop); 30-day bearer tokens in `user_sessions`.
- **Secure Credential Storage (**Implemented** / **Partially Implemented**):** Backend strips `password_hash` from all API responses. LLM API keys and integration tokens are stored in backend SQLite (`model_configs`, `integration_connections`); OS keychain encryption for backend `model_configs` is **Planned** (Electron password manager uses `safeStorage` where supported).
- **User Consent & Human Approval (**Implemented**):** Autonomous browser tasks mark consequential actions with `requires_approval`, pausing execution until the user approves.
- **Sandboxed Execution (**Implemented**):** Coding Sandbox enforces path confinement (`resolve_sandbox_path`), runs Python with `-I` (isolated mode), and enforces a 10-second execution timeout.
- **Browser Permission & Session Isolation (**Implemented**):** Electron `WebContentsView` runs with `contextIsolation: true`, `nodeIntegration: false`, and per-profile session partitions.
- **Prompt Injection Protection (**Partially Implemented**):** Page content is framed as untrusted context in system prompts and combined with human approval gates; formal classifier-based injection filtering is **Proposed**.
- **Audit Logging (**Implemented**):** Workflow errors, self-healing attempts, retrieval logs, and MCP tool calls are logged in SQLite (`audit_logs`, `retrieval_logs`, `mcp_tool_logs`).

---

## Chapter 11: Testing

### 11.1 Testing Strategy & Verified Results
- **Backend Unit & Integration Testing (**Implemented & Verified**):** `python -m pytest tests/test_orbit_backend.py -v` covers 7 end-to-end backend tests (`7 passed`):
  1. `test_health_and_models`
  2. `test_companions_and_memory`
  3. `test_rag_ingestion_query_and_abstention`
  4. `test_research_export_metrics_and_backup`
  5. `test_mcp_server_register_discover_and_call`
  6. `test_voice_go_to_the_youtube`
  7. `test_routines_library_and_companion_files`
- **TypeScript Static Verification (**Implemented & Verified**):** `npx tsc -p tsconfig.node.json --noEmit` and `npx tsc -p tsconfig.web.json --noEmit` verified with 0 errors.
- **Production Build Verification (**Implemented & Verified**):** `npm run build:web` (`dist-web/`) and `npm run build` (`out/` main, preload, renderer) verified.
- **Live Coding Sandbox API Smoke Check (**Verified**):** Verified `/api/v1/coding/files` and `/api/v1/coding/run` (`exit_code: 0`, `stdout: "5\n"`).
- **Automated Playwright E2E UI Suite & Load Testing:** **Planned / Proposed** (not yet implemented as an automated CI suite).

### 11.2 Manual & Integration Test Cases

| Test ID | Module | Test Scenario | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Backend Health | `GET /health` | Returns `200 OK` with `{"status":"ok"}` | Verified (`pytest`) |
| **TC-02** | AI Companions | Create companion & save memory key/value | Companion & memory persist in SQLite | Verified (`pytest`) |
| **TC-03** | RAG Pipeline | Upload doc, query matching & unrelated topics | Returns citations for match; abstains on miss | Verified (`pytest`) |
| **TC-04** | MCP Client | Register server, discover tools, call tool | Tool list discovered and invocation logged | Verified (`pytest`) |
| **TC-05** | Voice Intent | Send `"go to the youtube"` | Resolves navigation intent cleanly | Verified (`pytest`) |
| **TC-06** | Coding Sandbox | Save `.py`, click `Run Python` & `Run Tests` | `exit 0` and stdout displayed (`unittest` fallback if no `pytest`) | Verified (API + UI build) |
| **TC-07** | Desktop Auth | Click `Sign In` -> `Continue with Google` | Opens `accounts.google.com` directly, closes & signs in | To be confirmed on installed `v0.1.20+` |

---

## Chapter 12: Deployment and Maintenance

### 12.1 Architecture Overview

```mermaid
flowchart LR
    Dev["Developer Push / Tag (main / v*)"] --> GH["GitHub Repository (gowtham-v-data/Automaten)"]
    GH -->|Tag v*| GHA["GitHub Actions (release.yml)"]
    GHA --> WinExe["Windows NSIS Installer (.exe) on GitHub Releases"]
    Local["Local Build (npm run build:web)"] --> FB["Firebase Hosting (automaten-browser.web.app)"]
    GH -->|Backend Docker| Render["Render Web Service (clover-37ii.onrender.com)"]
```

### 12.2 Development & Local Execution Guide
1. **Clone Repository:**
   ```bash
   git clone https://github.com/gowtham-v-data/Automaten.git
   cd Automaten
   ```
2. **Install Frontend / Electron Dependencies:**
   ```bash
   npm install
   ```
3. **Install Backend Dependencies:**
   ```bash
   pip install -r backend/requirements.txt
   ```
4. **Run Development Mode:**
   - Start Backend: `uvicorn backend.main:app --reload --port 8000`
   - Start Electron + Vite UI: `npm run dev`

### 12.3 Production Deployment
- **Web Portal & Docs:** Build with `npm run build:web` -> deploy `dist-web/` via `firebase deploy --only hosting` (`firebase.json` rewrites `**` to `/index.html`).
- **Backend API:** Deployed via Docker on Render (`https://clover-37ii.onrender.com`).
- **Windows Desktop Installer:** Push a `v*` git tag -> `.github/workflows/release.yml` runs `npm run dist:win` (`CSC_IDENTITY_AUTO_DISCOVERY: false`) and uploads `Automaten.Setup.<version>.exe` to GitHub Releases.

### 12.4 Maintenance, Logging & Backup
- **Version Management:** Keep `package.json` `"version"`, `CURRENT_APP_VERSION` in `frontend/src/App.tsx`, and `frontend/src/config/landingConfig.ts` synchronized with release tags so in-app update notifications only trigger on newer releases.
- **Database Backup:** Backend provides export/backup endpoints (`research_export_metrics_and_backup`), and SQLite files can be backed up directly at rest.

---

## Chapter 13: Limitations and Future Enhancements

### 13.1 Current Implementation Limitations
- **Desktop OS Coverage:** Windows `.exe` installer is active; macOS and Linux installers are not yet built (**Planned**).
- **Web Mode Restrictions:** External websites blocking `iframe` embedding (`X-Frame-Options` / CSP) cannot render inside `WebReaderView` on the web portal, and DOM automation requires the Desktop Electron app.
- **Single-Node SQLite:** Suitable for desktop and small web workloads, but limits horizontal multi-instance backend scaling.
- **Google Search Rate Limits:** Automated agent queries to Google Search can trigger CAPTCHAs.

### 13.2 Future Enhancements & Roadmap

| Phase | Target Enhancements |
| :--- | :--- |
| **Phase 1 (Near-Term)** | macOS (`.dmg`) & Linux (`.AppImage`) CI builds; Dark theme toggle; Playwright E2E UI test suite |
| **Phase 2 (Mid-Term)** | Native Notion OAuth integration; Real-time WebSocket multi-user workspace sync; Optional meta-search API integration (Brave/Tavily) |
| **Phase 3 (Long-Term)** | PostgreSQL + `pgvector` / Qdrant backend migration; Encrypted OS keychain credential vault; Enterprise SSO & RBAC |

---

## Chapter 14: Conclusion

**AUTOMATEN** demonstrates how a modern desktop web browser can evolve from a passive page renderer into an intelligent, agentic workspace. By combining Chromium (`Electron` + `WebContentsView`), a clean Front-inspired `React` workspace, a `FastAPI` + `LangGraph` orchestration backend, hybrid `SQLite FTS5` + vector RAG, MCP tool routing, and an isolated Python/HTML Coding Sandbox, AUTOMATEN streamlines research, software development, and daily digital workflows while keeping the user in explicit control.

---

## Chapter 15: References & Glossary

### 15.1 Glossary of Technical Terms
- **Agentic Browser:** A web browser equipped with AI agents capable of planning, navigating, extracting context, and executing permitted actions.
- **A2A (Agent-to-Agent):** Structured message passing between specialized agents (e.g., Planner, Research, Verification, Reporting).
- **DAG (Directed Acyclic Graph):** Dependency graph used by the multi-agent orchestrator to sequence and parallelize subtasks.
- **IPC (Inter-Process Communication):** Message channel between Electron's Main process (`desktop/main`) and React Renderer (`frontend/src`).
- **MCP (Model Context Protocol):** Open protocol for discovering and invoking external tools and data sources over HTTP or stdio.
- **RAG (Retrieval-Augmented Generation):** Grounding LLM responses in retrieved document chunks and citations rather than model weights alone.

### 15.2 Official Documentation & Technology References
1. **Electron Documentation:** https://www.electronjs.org/docs/latest
2. **React Documentation:** https://react.dev/
3. **TypeScript Documentation:** https://www.typescriptlang.org/docs/
4. **Tailwind CSS Documentation:** https://tailwindcss.com/docs
5. **FastAPI Documentation:** https://fastapi.tiangolo.com/
6. **LangGraph Documentation:** https://langchain-ai.github.io/langgraph/
7. **SQLite FTS5 Extension:** https://www.sqlite.org/fts5.html
8. **Model Context Protocol (MCP):** https://modelcontextprotocol.io/
9. **Ollama Documentation:** https://ollama.com/
10. **Google Identity Services (OAuth 2.0):** https://developers.google.com/identity/gsi/web/guides/overview
11. **Firebase Hosting Documentation:** https://firebase.google.com/docs/hosting
12. **Mermaid Diagram Syntax:** https://mermaid.js.org/intro/
