# AUTOMATEN — Manual Testing Guide (`MANUAL_TESTING.md`)

**Product:** AUTOMATEN — Agentic AI Browser  
**Document Purpose:** Complete, step-by-step manual testing guide for QA engineers, developers, and testers to verify all implemented and partially implemented modules using safe, realistic sample inputs.

---

## 1. Getting Started & Testing Rules

1. **Initial Status:** All test cases start as `Not Started`. Never mark a test as `Pass` automatically—only mark `Pass`, `Fail`, or `Blocked` after personally observing the actual result.
2. **Safe Test Data Only:** Always use the provided sample inputs, sandbox tokens, or test accounts (e.g., `https://example.com`, `tester@example.com`). Never run destructive actions against real user accounts.
3. **Environment Prerequisites:**
   - **Desktop App:** Launch AUTOMATEN Desktop (`npm run dev` or installed `.exe`).
   - **Web Workspace:** Open the web app (`https://automaten-browser.web.app` or `http://localhost:5173`).
   - **Backend & LLM:** Ensure the backend is reachable and at least one LLM provider (Gemini, OpenAI, Claude, or local Ollama) is configured in **Settings** for AI-powered tests.
4. **Bug Reporting:** Whenever a test is marked `Fail`, log a bug in Section 4 and link its `BUG-XXX` ID in the test case's **Bug Reference** field.

---

## 2. Test Execution Summary Matrix

| Test ID | Module | Title | Category | Priority | Impl. Status | Execution Status | Bug Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-001 | AI Assistant | Answer a standard user question | Functional Testing | Critical | Implemented | Not Started | — |
| TC-002 | AI Assistant | Follow-up study plan & conversation history | Functional Testing | High | Implemented | Not Started | — |
| TC-003 | AI Assistant | Empty input validation (Negative Test) | Negative Testing | Medium | Implemented | Not Started | — |
| TC-004 | Browser | Navigate to website via Address Bar & multiple tabs | Functional Testing | Critical | Implemented | Not Started | — |
| TC-005 | Browser | Bookmarks & Browsing History persistence | Functional Testing | High | Implemented | Not Started | — |
| TC-006 | AI Agents & Companions | Create a custom AI Companion and run a task | Functional Testing | Critical | Implemented | Not Started | — |
| TC-007 | Agent-to-Agent Communication | Multi-agent delegation and A2A handoff | End-to-End Testing | High | Implemented | Not Started | — |
| TC-008 | Workflow Automation (Routines) | Create and manually trigger a Routine | Functional Testing | High | Implemented | Not Started | — |
| TC-009 | Self-Healing | Controlled failure detection & recovery diagnostics | Integration Testing | High | Implemented | Not Started | — |
| TC-010 | Self-Healing | Human approval gate before sensitive actions | Security Testing | Critical | Implemented | Not Started | — |
| TC-011 | RAG Knowledge Base | Ingest sample document and query with citations | Functional Testing | Critical | Implemented | Not Started | — |
| TC-012 | RAG Knowledge Base | Unrelated query abstention & document deletion | Validation Testing | High | Implemented | Not Started | — |
| TC-013 | Voice Assistant | Voice command execution & microphone permission denial | Functional Testing | Medium | Implemented | Not Started | — |
| TC-014 | Coding Workspace | Create, save, and run a Python file in Coding Sandbox | Functional Testing | Critical | Implemented | Not Started | — |
| TC-015 | Coding Workspace | Run automated tests & Preview HTML in tab | Functional Testing | High | Implemented | Not Started | — |
| TC-016 | Coding Workspace | Import code From Page & Coding Agent assist | Integration Testing | High | Implemented | Not Started | — |
| TC-017 | Local AI Models (Ollama) | Configure and test local Ollama model provider | Integration Testing | Medium | Implemented | Not Started | — |
| TC-018 | Integrations & MCP | Connect MCP Server and ask in natural language | Integration Testing | High | Implemented | Not Started | — |
| TC-019 | Integrations & MCP | Integration authorization & invalid credential handling | Negative Testing | High | Partially Implemented | Not Started | — |
| TC-020 | Authentication & Security | Email/Password Sign Up, Sign In, and Sign Out | Security Testing | Critical | Implemented | Not Started | — |
| TC-021 | Authentication & Security | Invalid password & Google OAuth popup flow | Security Testing | High | Implemented | Not Started | — |
| TC-022 | Settings & Toy Buddy | Switch between all 10 Animal Toy Buddies & Funny Actions | UI Testing | Medium | Implemented | Not Started | — |
| TC-023 | Browser | Responsive layout across Desktop and Mobile viewports | Responsive Testing | High | Implemented | Not Started | — |
| TC-024 | Browser | Keyboard navigation & Accessibility check | Accessibility Testing | Medium | Partially Implemented | Not Started | — |
| TC-025 | Coding Workspace | Sandbox path traversal & timeout protection | Security Testing | Critical | Implemented | Not Started | — |
| TC-026 | AI Assistant | Regression smoke check on theme & navigation | Regression Testing | Medium | Implemented | Not Started | — |

---

## 3. Detailed Manual Test Cases

### TC-001: Answer a standard user question
- **Module:** AI Assistant
- **Category:** Functional Testing | **Priority:** Critical | **Status:** Implemented
- **Objective:** Verify that the AI Assistant can answer a normal user question.
- **Preconditions:**
  - AUTOMATEN is running.
  - User has opened the browser workspace.
  - A default AI model configuration is available in Settings or backend.
- **Real-Time Sample Input:** `Explain what an AI agent is with a simple example.`
- **Step-by-Step Instructions:**
  1. Open AUTOMATEN.
  2. Navigate to the **AI Assistant** panel from the left rail or AI button.
  3. Click the message input field.
  4. Enter the sample question.
  5. Click **Send** and wait for the response.
  6. Read the generated response and compare it with the expected behavior.
- **Expected Result:** The assistant returns a relevant explanation without displaying an application error.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-002: Follow-up study plan & conversation history
- **Module:** AI Assistant
- **Category:** Functional Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify multi-turn context retention and conversation history in AI Assistant.
- **Preconditions:**
  - AI Assistant panel is open with a configured model.
- **Real-Time Sample Input:** `Create a three-day study plan for learning Python.`
- **Step-by-Step Instructions:**
  1. Enter the sample input and click **Send**.
  2. Wait for the 3-day study plan response.
  3. Send a follow-up question: `"Add 2 practice exercises for Day 1."`
  4. Verify the follow-up references Day 1 of the generated plan.
- **Expected Result:** The assistant preserves context across turns and persists messages in history.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-003: Empty input validation (Negative Test)
- **Module:** AI Assistant
- **Category:** Negative Testing | **Priority:** Medium | **Status:** Implemented
- **Objective:** Verify that submitting empty or whitespace-only input does not trigger an API error.
- **Preconditions:**
  - AI Assistant panel is open.
- **Real-Time Sample Input:** `   (empty / spaces only)`
- **Step-by-Step Instructions:**
  1. Click the AI Assistant message input.
  2. Leave it blank or type only spaces.
  3. Observe the **Send** button state or press `Enter`.
- **Expected Result:** Send remains disabled or ignored cleanly without calling the backend or crashing.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-004: Navigate to website via Address Bar & multiple tabs
- **Module:** Browser
- **Category:** Functional Testing | **Priority:** Critical | **Status:** Implemented
- **Objective:** Verify website loading, multi-tab switching, and address bar navigation.
- **Preconditions:**
  - AUTOMATEN Desktop or Web workspace is open.
- **Real-Time Sample Input:** `https://example.com`
- **Step-by-Step Instructions:**
  1. Click the **+ New Tab** button to open a new tab.
  2. Click the Address Bar and enter `https://example.com`.
  3. Press `Enter` and wait for the page to load.
  4. Open a second tab and navigate to `https://www.wikipedia.org`.
  5. Switch between tabs and close one tab.
- **Expected Result:** Both tabs load cleanly (Desktop Chromium WebContentsView or WebReaderView in Web mode) and tab switching works smoothly.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-005: Bookmarks & Browsing History persistence
- **Module:** Browser
- **Category:** Functional Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify bookmarking a page and viewing it in Bookmarks & History panels.
- **Preconditions:**
  - At least one webpage (e.g., `https://example.com`) has been visited.
- **Real-Time Sample Input:** `https://example.com`
- **Step-by-Step Instructions:**
  1. Navigate to `https://example.com`.
  2. Click the **Star (Bookmark)** icon in the address bar.
  3. Open **Bookmarks** from the left rail under Browser.
  4. Open **History** from the left rail under Browser.
- **Expected Result:** The page appears in both Bookmarks and History lists and can be reopened by clicking.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-006: Create a custom AI Companion and run a task
- **Module:** AI Agents & Companions
- **Category:** Functional Testing | **Priority:** Critical | **Status:** Implemented
- **Objective:** Verify creating, saving, and chatting with a custom AI Companion.
- **Preconditions:**
  - Backend is running with a default LLM configured.
- **Real-Time Sample Input:** `Name: Energy Researcher | Task: Research the benefits of renewable energy and prepare a short summary.`
- **Step-by-Step Instructions:**
  1. Open **AI Companions** from the left rail.
  2. Click **New Companion**, enter a name, description, and instructions.
  3. Save the companion.
  4. Click **Chat** on the newly created companion card.
  5. Enter the sample task and submit.
- **Expected Result:** Companion saves, persists on refresh, and returns a renewable energy summary.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-007: Multi-agent delegation and A2A handoff
- **Module:** Agent-to-Agent Communication
- **Category:** End-to-End Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify multi-agent planning, A2A message passing, and final report synthesis.
- **Preconditions:**
  - Multi-Agent Orchestrator panel is open; backend & LLM configured.
- **Real-Time Sample Input:** `Research the benefits of solar and wind energy, then summarize the key findings into an executive brief.`
- **Step-by-Step Instructions:**
  1. Open **Multi-Agent** from the left rail under Tools.
  2. Enter the sample goal in the orchestrator input.
  3. Start the orchestration run.
  4. Inspect the execution steps (`Planner -> Research -> Verification -> Reporting`) and A2A messages.
- **Expected Result:** Steps complete sequentially/concurrently, A2A messages show handoff, and a combined report is generated.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-008: Create and manually trigger a Routine
- **Module:** Workflow Automation (Routines)
- **Category:** Functional Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify creating a scheduled/manual routine and viewing its execution run.
- **Preconditions:**
  - Routines panel is accessible.
- **Real-Time Sample Input:** `Name: Daily Tech Brief | Schedule: 0 9 * * * | Prompt: Summarize top 3 AI news topics.`
- **Step-by-Step Instructions:**
  1. Open **Routines** from the left rail.
  2. Create a new routine with a name, trigger/cron schedule, and prompt.
  3. Save the routine.
  4. Click **Run Now** to manually trigger it.
  5. Check the routine run history.
- **Expected Result:** Routine saves and logs a new run entry in routine execution history.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-009: Controlled failure detection & recovery diagnostics
- **Module:** Self-Healing
- **Category:** Integration Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify that workflow errors are logged, diagnosed, and surfaced in Self-Healing logs.
- **Preconditions:**
  - Research & System panel (Self-Healing section) is accessible.
- **Real-Time Sample Input:** `Simulate a failed step (e.g. missing selector or invalid test URL in a safe test task).`
- **Step-by-Step Instructions:**
  1. Trigger a safe failing task or inspect workflow error logs in **Research & System**.
  2. Verify the failure appears in workflow errors.
  3. Trigger AI diagnosis / recovery.
  4. Verify diagnosis and recovery attempt records are displayed.
- **Expected Result:** Error is captured, diagnosis is generated, and recovery status is logged without crashing the app.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-010: Human approval gate before sensitive actions
- **Module:** Self-Healing
- **Category:** Security Testing | **Priority:** Critical | **Status:** Implemented
- **Objective:** Verify autonomous browser tasks pause for user approval before consequential actions.
- **Preconditions:**
  - AUTOMATEN Desktop app is running with a webpage open.
- **Real-Time Sample Input:** `Open example.com and submit a test form.`
- **Step-by-Step Instructions:**
  1. Open **AI Assistant -> Task / Agent** mode.
  2. Run a task that involves a form submit or write action.
  3. Observe the task status when it reaches the sensitive step.
- **Expected Result:** Execution pauses in `waiting_approval` state until the user clicks **Approve** or **Cancel**.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-011: Ingest sample document and query with citations
- **Module:** RAG Knowledge Base
- **Category:** Functional Testing | **Priority:** Critical | **Status:** Implemented
- **Objective:** Verify document upload, indexing, and grounded Q&A retrieval.
- **Preconditions:**
  - Knowledge Base (RAG) panel is open.
- **Real-Time Sample Input:** `Doc: "AUTOMATEN is an AI-powered browser that supports autonomous agents and workflow automation." | Question: "What does AUTOMATEN support?"`
- **Step-by-Step Instructions:**
  1. Open **Knowledge Base** from the left rail.
  2. Create a new Knowledge Base collection (e.g., `"Test KB"`).
  3. Upload or paste a sample `.txt`/`.md` file containing the sample text.
  4. Wait for indexing to complete.
  5. Query: `"What does AUTOMATEN support?"`
- **Expected Result:** Response cites the uploaded document and mentions autonomous agents and workflow automation.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-012: Unrelated query abstention & document deletion
- **Module:** RAG Knowledge Base
- **Category:** Validation Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify RAG abstains on unrelated questions and supports clean document deletion.
- **Preconditions:**
  - `Test KB` from TC-011 exists.
- **Real-Time Sample Input:** `Question: "What is the capital of Mars in 1850?"`
- **Step-by-Step Instructions:**
  1. Query the `Test KB` with the unrelated question.
  2. Verify the system abstains or reports insufficient evidence.
  3. Delete the uploaded sample document from the collection.
  4. Re-query `"What does AUTOMATEN support?"` to confirm removal.
- **Expected Result:** Unrelated query triggers abstention; deleted document no longer appears in retrieval results.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-013: Voice command execution & microphone permission denial
- **Module:** Voice Assistant
- **Category:** Functional Testing | **Priority:** Medium | **Status:** Implemented
- **Objective:** Verify voice command intent routing (via Web Speech API or Whisper fallback), `Ctrl+Shift+M` shortcut, and graceful handling when microphone access is denied.
- **Preconditions:**
  - Browser/OS microphone available (or denied for negative test).
- **Real-Time Sample Input:** `Open example.com.`
- **Step-by-Step Instructions:**
  1. Click the **Microphone (Voice Control)** icon next to the Address Bar (or press `Ctrl+Shift+M`).
  2. Grant microphone permission when prompted.
  3. Speak `"Open example.com."` (or type it in the popover input and click **Run**).
  4. Also test denying microphone permission and verify no crash occurs.
- **Expected Result:** Granted permission routes navigation intent cleanly; denied permission displays a non-crashing fallback.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-014: Create, save, and run a Python file in Coding Sandbox
- **Module:** Coding Workspace
- **Category:** Functional Testing | **Priority:** Critical | **Status:** Implemented
- **Objective:** Verify creating a file, saving Python code, and executing it in the isolated sandbox.
- **Preconditions:**
  - Coding Sandbox panel is accessible.
- **Real-Time Sample Input:** `print("Hello from AUTOMATEN")`
- **Step-by-Step Instructions:**
  1. Open **Coding Sandbox** from the left rail or right icon rail.
  2. Click **+** to create `test_hello.py` (or select `main.py`).
  3. Enter: `print("Hello from AUTOMATEN")`
  4. Click **Save** (floppy icon), then click **Run Python**.
- **Expected Result:** Sandbox Output displays `exit 0` and stdout: `Hello from AUTOMATEN`.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-015: Run automated tests & Preview HTML in tab
- **Module:** Coding Workspace
- **Category:** Functional Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify Run Tests (pytest/unittest fallback) and HTML Preview Tab.
- **Preconditions:**
  - Coding Sandbox panel is open.
- **Real-Time Sample Input:** `<h1>Hello AUTOMATEN</h1>`
- **Step-by-Step Instructions:**
  1. Create `test_math.py` with a `unittest.TestCase` asserting `2 + 3 == 5`, save, and click **Run Tests**.
  2. Verify Sandbox Output shows `exit 0`.
  3. Create `demo.html` with `<h1>Hello AUTOMATEN</h1>` and click **Preview Tab**.
- **Expected Result:** Tests pass with `exit 0`; Preview Tab opens a new browser tab rendering the HTML heading.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-016: Import code From Page & Coding Agent assist
- **Module:** Coding Workspace
- **Category:** Integration Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify From Page extraction and Coding Agent code generation.
- **Preconditions:**
  - A webpage (e.g., W3Schools Python) is open in the active tab and a default LLM is set.
- **Real-Time Sample Input:** `Write a Python function to reverse a string.`
- **Step-by-Step Instructions:**
  1. Open `https://www.w3schools.com/python/python_syntax.asp` in a tab (or ask Coding Agent directly).
  2. In Coding Sandbox, click **From Page** or enter the sample prompt in **Coding Agent** and click **Ask**.
  3. Click **Apply code** to editor and **Run Python**.
- **Expected Result:** Coding Agent returns valid Python code, applies it to the editor, and runs cleanly.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-017: Configure and test local Ollama model provider
- **Module:** Local AI Models (Ollama)
- **Category:** Integration Testing | **Priority:** Medium | **Status:** Implemented
- **Objective:** Verify switching default LLM provider to local Ollama.
- **Preconditions:**
  - Ollama is installed and running locally at `http://localhost:11434` with a model pulled.
- **Real-Time Sample Input:** `Provider: ollama | Endpoint: http://localhost:11434 | Model: llama3.2`
- **Step-by-Step Instructions:**
  1. Open **Settings -> Model Configurations**.
  2. Add an Ollama model configuration with the local endpoint.
  3. Set it as default and send a prompt in **AI Assistant**.
- **Expected Result:** AI Assistant responds using the local Ollama instance without cloud API calls.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-018: Connect MCP Server and ask in natural language
- **Module:** Integrations & MCP
- **Category:** Integration Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify adding an MCP server, discovering tools, and querying via Ask Connected MCP Tools.
- **Preconditions:**
  - MCP Servers & Files panel is open; valid test MCP server URL/token available.
- **Real-Time Sample Input:** `Prompt: List available tools or repositories (with valid sandbox token).`
- **Step-by-Step Instructions:**
  1. Open **MCP Servers** from the left rail.
  2. Add an HTTP or stdio MCP server (using sandbox/test credentials only).
  3. Click **Refresh** to discover tools.
  4. Enter a plain-English query in **Ask Connected MCP Tools** and click **Ask**.
- **Expected Result:** MCP server shows `Connected`, lists discovered tools, and returns structured tool output.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-019: Integration authorization & invalid credential handling
- **Module:** Integrations & MCP
- **Category:** Negative Testing | **Priority:** High | **Status:** Partially Implemented
- **Objective:** Verify safe error handling for invalid/expired integration tokens and disconnect flow.
- **Preconditions:**
  - Integrations panel is open; use sandbox/test credentials only.
- **Real-Time Sample Input:** `Invalid token: "invalid_test_token_123"`
- **Step-by-Step Instructions:**
  1. Open **Integrations** from the left rail.
  2. Attempt to connect a test integration (e.g., n8n or GitHub) with an invalid token.
  3. Verify a clear error message is returned.
  4. Connect with a valid sandbox account, run a safe read operation, then disconnect.
- **Expected Result:** Invalid credentials fail safely with an informative error; disconnect removes active access.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-020: Email/Password Sign Up, Sign In, and Sign Out
- **Module:** Authentication & Security
- **Category:** Security Testing | **Priority:** Critical | **Status:** Implemented
- **Objective:** Verify account creation, login, session persistence, and sign out.
- **Preconditions:**
  - Auth modal is accessible via **Sign In** button.
- **Real-Time Sample Input:** `Email: tester@example.com | Password: TestUser123!`
- **Step-by-Step Instructions:**
  1. Click **Sign In** in the left workspace rail.
  2. Switch to **Sign up**, enter test name, email, and password (min 6 chars), and submit.
  3. Verify user avatar initials appear in the bottom-left card.
  4. Refresh the app and verify session persists, then click **Sign Out**.
- **Expected Result:** User authenticates, persists across reload, and clears session on Sign Out.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-021: Invalid password & Google OAuth popup flow
- **Module:** Authentication & Security
- **Category:** Security Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify wrong password rejection and Google OAuth account chooser flow.
- **Preconditions:**
  - Internet access; Google Cloud Authorized Redirect URI configured for current origin.
- **Real-Time Sample Input:** `Wrong password: "wrongpass" | Valid Google test account`
- **Step-by-Step Instructions:**
  1. Open **Sign In** modal and submit a known email with an incorrect password.
  2. Verify a `401 Invalid email or password` error is shown.
  3. Click **Continue with Google** and complete sign-in in the Google account chooser.
- **Expected Result:** Invalid password is rejected cleanly; Google Sign-In opens `accounts.google.com` directly and authenticates.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-022: Switch between all 10 Animal Toy Buddies & Funny Actions
- **Module:** Settings & Toy Buddy
- **Category:** UI Testing | **Priority:** Medium | **Status:** Implemented
- **Objective:** Verify selecting any of the 10 Toy Buddies updates the character and triggers its signature funny action.
- **Preconditions:**
  - Roaming Toy Buddy is visible at the bottom of the workspace.
- **Real-Time Sample Input:** `Select Fox Buddy (Drama-Filled Faceplant), Panda Buddy (Bubblegum Lift-Off), Bear Buddy (Backpack Mystery Dig).`
- **Step-by-Step Instructions:**
  1. Click the Toy Buddy selector pill at the bottom-right.
  2. Select Fox Buddy, then Panda Buddy, then Bear Buddy, then Tiger Buddy.
  3. Click **Funny Action** and also test **Hide**.
- **Expected Result:** Buddy switches immediately across roaming and sidebar views and plays the selected funny animation.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-023: Responsive layout across Desktop and Mobile viewports
- **Module:** Browser
- **Category:** Responsive Testing | **Priority:** High | **Status:** Implemented
- **Objective:** Verify workspace rail collapses into a drawer on narrow screens without overlapping content.
- **Preconditions:**
  - AUTOMATEN web or desktop window open.
- **Real-Time Sample Input:** `Resize viewport to 375px width (mobile) and 1280px width (desktop).`
- **Step-by-Step Instructions:**
  1. Resize window to `375px` width.
  2. Verify the Left Workspace Rail hides and the top-left Panel toggle button appears.
  3. Open the mobile drawer, select a tool, and verify the Right Sidebar opens cleanly.
- **Expected Result:** No horizontal overflow or clipped buttons; navigation drawers open and close smoothly.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-024: Keyboard shortcuts, Copy/Paste, Drag & Drop, and Accessibility check
- **Module:** Browser
- **Category:** Accessibility Testing | **Priority:** Medium | **Status:** Implemented
- **Objective:** Verify global keyboard shortcuts (even while a webpage is focused), native Copy/Cut/Paste context menus, and drag-and-drop tab reordering / URL drop.
- **Preconditions:**
  - AUTOMATEN workspace open.
- **Real-Time Sample Input:** `Press Ctrl+T, Ctrl+C / Ctrl+V, drag a tab, and press Escape.`
- **Step-by-Step Instructions:**
  1. Click inside an open webpage and press `Ctrl+T` (new tab), `Ctrl+L` (focus address bar), `Ctrl+R` (reload), `Alt+Left` (back), and `Ctrl+Shift+M` (voice control).
  2. Test `Ctrl+C` / `Ctrl+V` and right-click context menu (**Copy**, **Paste**, **Select All**) in both the address bar and inside a webpage.
  3. Drag a tab horizontally onto another tab in the tab bar to reorder it, and drop a URL onto the workspace to open it.
  4. Open **Sign In** modal and press `Escape` to close it.
- **Expected Result:** All shortcuts work whether UI or webpage is focused, Copy/Paste and context menus work natively, and drag-and-drop reorders tabs or opens dropped URLs/files cleanly.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-025: Sandbox path traversal & timeout protection
- **Module:** Coding Workspace
- **Category:** Security Testing | **Priority:** Critical | **Status:** Implemented
- **Objective:** Verify Coding Sandbox blocks directory traversal and terminates infinite loops.
- **Preconditions:**
  - Coding Sandbox panel is open.
- **Real-Time Sample Input:** `Filename: ../secret.py | Code: while True: pass`
- **Step-by-Step Instructions:**
  1. Attempt to create a file named `../secret.py`.
  2. Verify the backend rejects the path with a `400` error.
  3. In `main.py`, enter `while True: pass` and click **Run Python**.
- **Expected Result:** Path traversal is blocked; infinite loop times out safely after 10 seconds.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

### TC-026: Regression smoke check on theme & navigation
- **Module:** AI Assistant
- **Category:** Regression Testing | **Priority:** Medium | **Status:** Implemented
- **Objective:** Verify no broken panels, console errors, or missing icons across all sidebar tools.
- **Preconditions:**
  - AUTOMATEN workspace is open.
- **Real-Time Sample Input:** `Cycle through AI Assistant, Companions, Routines, Library, Multi-Agent, RAG, Coding, MCP, Integrations, Settings.`
- **Step-by-Step Instructions:**
  1. Click each item in the Left Workspace Rail.
  2. Verify each panel renders cleanly without blank screens or uncaught errors.
- **Expected Result:** All implemented panels render cleanly with consistent Front-style styling.
- **Actual Result:** _[Enter observations here]_
- **Execution Status:** `[ ] Not Started` `[ ] In Progress` `[ ] Pass` `[ ] Fail` `[ ] Blocked`
- **Bug Reference:** _[None]_

---

## 4. Bug Report Template

Copy this template for each failed test case:

```markdown
### BUG-001: <Short Bug Title>
- **Linked Test Case:** TC-XXX
- **Severity:** Critical | High | Medium | Low
- **Status:** Open | Resolved
- **Description:** <Clear summary of what went wrong>
- **Steps to Reproduce:**
  1. ...
  2. ...
- **Expected Result:** ...
- **Actual Result:** ...
- **Screenshot / Evidence:** <Attach file path or image>
```

---

## 5. Final Test Report Template

| Metric | Count |
| :--- | :--- |
| Total Test Cases | 26 |
| Not Started | 26 |
| In Progress | 0 |
| Passed | 0 |
| Failed | 0 |
| Blocked | 0 |
| Open Bugs | 0 |
| Completion % | 0% |
