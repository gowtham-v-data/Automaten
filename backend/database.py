import sqlite3
import json
import time
import uuid
from contextlib import contextmanager
from typing import Any, Dict, Generator, List, Optional
from backend.config import settings


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS model_configs (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                provider TEXT NOT NULL,
                model TEXT NOT NULL,
                endpoint TEXT,
                api_key TEXT,
                temperature REAL NOT NULL DEFAULT 0.3,
                is_default INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                page_url TEXT,
                page_title TEXT,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS tasks (
                id TEXT PRIMARY KEY,
                instruction TEXT NOT NULL,
                status TEXT NOT NULL,
                summary TEXT,
                error TEXT,
                max_steps INTEGER NOT NULL DEFAULT 15,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS task_steps (
                id TEXT PRIMARY KEY,
                task_id TEXT NOT NULL,
                step_number INTEGER NOT NULL,
                action_type TEXT NOT NULL,
                action_payload TEXT NOT NULL,
                reason TEXT,
                status TEXT NOT NULL,
                result_message TEXT,
                requires_approval INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS agents (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                avatar TEXT NOT NULL DEFAULT '🤖',
                system_instructions TEXT NOT NULL DEFAULT '',
                personality TEXT NOT NULL DEFAULT 'helpful and concise',
                model_config_id TEXT,
                tools TEXT NOT NULL DEFAULT '[]',
                permissions TEXT NOT NULL DEFAULT '{}',
                memory_enabled INTEGER NOT NULL DEFAULT 1,
                max_steps INTEGER NOT NULL DEFAULT 10,
                is_archived INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS agent_conversations (
                id TEXT PRIMARY KEY,
                agent_id TEXT NOT NULL,
                title TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY(agent_id) REFERENCES agents(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS agent_messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                agent_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                page_url TEXT,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(conversation_id) REFERENCES agent_conversations(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS agent_memory (
                id TEXT PRIMARY KEY,
                agent_id TEXT NOT NULL,
                memory_key TEXT NOT NULL,
                memory_value TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY(agent_id) REFERENCES agents(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS orchestration_runs (
                id TEXT PRIMARY KEY,
                goal TEXT NOT NULL,
                status TEXT NOT NULL,
                plan_json TEXT,
                final_report TEXT,
                error TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS orchestration_steps (
                id TEXT PRIMARY KEY,
                run_id TEXT NOT NULL,
                step_key TEXT NOT NULL,
                agent_role TEXT NOT NULL,
                title TEXT NOT NULL,
                instruction TEXT NOT NULL,
                depends_on TEXT NOT NULL DEFAULT '[]',
                status TEXT NOT NULL,
                output TEXT,
                error TEXT,
                started_at INTEGER,
                completed_at INTEGER,
                FOREIGN KEY(run_id) REFERENCES orchestration_runs(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS a2a_messages (
                id TEXT PRIMARY KEY,
                run_id TEXT NOT NULL,
                sender_agent TEXT NOT NULL,
                receiver_agent TEXT NOT NULL,
                message_type TEXT NOT NULL,
                payload TEXT NOT NULL,
                priority TEXT NOT NULL DEFAULT 'normal',
                status TEXT NOT NULL DEFAULT 'delivered',
                created_at INTEGER NOT NULL,
                FOREIGN KEY(run_id) REFERENCES orchestration_runs(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS knowledge_bases (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                access_scope TEXT NOT NULL DEFAULT 'private',
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY,
                kb_id TEXT NOT NULL,
                title TEXT NOT NULL,
                source_type TEXT NOT NULL,
                source_uri TEXT NOT NULL,
                content_hash TEXT NOT NULL,
                version INTEGER NOT NULL DEFAULT 1,
                chunk_count INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY(kb_id) REFERENCES knowledge_bases(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS document_chunks (
                id TEXT PRIMARY KEY,
                document_id TEXT NOT NULL,
                kb_id TEXT NOT NULL,
                chunk_index INTEGER NOT NULL,
                content TEXT NOT NULL,
                metadata_json TEXT NOT NULL DEFAULT '{}',
                embedding_json TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(document_id) REFERENCES documents(id) ON DELETE CASCADE,
                FOREIGN KEY(kb_id) REFERENCES knowledge_bases(id) ON DELETE CASCADE
            );

            CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
                chunk_id UNINDEXED,
                kb_id UNINDEXED,
                document_id UNINDEXED,
                content
            );

            CREATE TABLE IF NOT EXISTS retrieval_logs (
                id TEXT PRIMARY KEY,
                kb_id TEXT NOT NULL,
                query TEXT NOT NULL,
                rewritten_query TEXT,
                top_score REAL NOT NULL DEFAULT 0.0,
                abstained INTEGER NOT NULL DEFAULT 0,
                citations_json TEXT NOT NULL DEFAULT '[]',
                created_at INTEGER NOT NULL,
                FOREIGN KEY(kb_id) REFERENCES knowledge_bases(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS workflow_errors (
                id TEXT PRIMARY KEY,
                task_id TEXT,
                step_id TEXT,
                failure_category TEXT NOT NULL,
                error_message TEXT NOT NULL,
                action_payload TEXT NOT NULL,
                page_url TEXT,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS ai_diagnoses (
                id TEXT PRIMARY KEY,
                error_id TEXT NOT NULL,
                root_cause TEXT NOT NULL,
                strategy TEXT NOT NULL,
                confidence REAL NOT NULL DEFAULT 0.0,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(error_id) REFERENCES workflow_errors(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS recovery_attempts (
                id TEXT PRIMARY KEY,
                error_id TEXT NOT NULL,
                task_id TEXT,
                attempt_number INTEGER NOT NULL,
                recovery_action TEXT NOT NULL,
                status TEXT NOT NULL,
                outcome_message TEXT,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(error_id) REFERENCES workflow_errors(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS audit_logs (
                id TEXT PRIMARY KEY,
                event_type TEXT NOT NULL,
                actor TEXT NOT NULL,
                target_id TEXT,
                details TEXT NOT NULL DEFAULT '{}',
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS integrations (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                auth_type TEXT NOT NULL,
                description TEXT NOT NULL,
                supported_actions TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE IF NOT EXISTS integration_connections (
                id TEXT PRIMARY KEY,
                integration_id TEXT NOT NULL,
                account_label TEXT NOT NULL,
                encrypted_secret TEXT NOT NULL,
                endpoint_url TEXT,
                status TEXT NOT NULL DEFAULT 'connected',
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL,
                FOREIGN KEY(integration_id) REFERENCES integrations(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS integration_permissions (
                id TEXT PRIMARY KEY,
                connection_id TEXT NOT NULL,
                allow_read INTEGER NOT NULL DEFAULT 1,
                allow_draft INTEGER NOT NULL DEFAULT 1,
                require_approval_for_write INTEGER NOT NULL DEFAULT 1,
                FOREIGN KEY(connection_id) REFERENCES integration_connections(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS integration_events (
                id TEXT PRIMARY KEY,
                connection_id TEXT NOT NULL,
                action_name TEXT NOT NULL,
                status TEXT NOT NULL,
                details TEXT NOT NULL DEFAULT '{}',
                created_at INTEGER NOT NULL,
                FOREIGN KEY(connection_id) REFERENCES integration_connections(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS marketplace_agents (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL,
                avatar TEXT NOT NULL DEFAULT '🤖',
                author TEXT NOT NULL DEFAULT 'Project Orbit',
                category TEXT NOT NULL DEFAULT 'productivity',
                system_instructions TEXT NOT NULL,
                tools TEXT NOT NULL DEFAULT '[]',
                permissions TEXT NOT NULL DEFAULT '{}',
                latest_version TEXT NOT NULL DEFAULT '1.0.0',
                visibility TEXT NOT NULL DEFAULT 'public',
                security_status TEXT NOT NULL DEFAULT 'verified',
                install_count INTEGER NOT NULL DEFAULT 0,
                rating_avg REAL NOT NULL DEFAULT 5.0,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS marketplace_versions (
                id TEXT PRIMARY KEY,
                marketplace_agent_id TEXT NOT NULL,
                version TEXT NOT NULL,
                changelog TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL,
                FOREIGN KEY(marketplace_agent_id) REFERENCES marketplace_agents(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS marketplace_reviews (
                id TEXT PRIMARY KEY,
                marketplace_agent_id TEXT NOT NULL,
                author TEXT NOT NULL,
                rating INTEGER NOT NULL,
                comment TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL,
                FOREIGN KEY(marketplace_agent_id) REFERENCES marketplace_agents(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS agent_installations (
                id TEXT PRIMARY KEY,
                marketplace_agent_id TEXT NOT NULL,
                local_agent_id TEXT NOT NULL,
                installed_version TEXT NOT NULL,
                installed_at INTEGER NOT NULL,
                FOREIGN KEY(marketplace_agent_id) REFERENCES marketplace_agents(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                owner_name TEXT NOT NULL DEFAULT 'Default User',
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS workspace_members (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                member_email TEXT NOT NULL,
                role TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS shared_resources (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                resource_type TEXT NOT NULL,
                resource_id TEXT NOT NULL,
                resource_name TEXT NOT NULL,
                shared_by TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS workspace_activity (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                actor TEXT NOT NULL,
                action TEXT NOT NULL,
                details TEXT NOT NULL DEFAULT '{}',
                created_at INTEGER NOT NULL,
                FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS research_reports (
                id TEXT PRIMARY KEY,
                topic TEXT NOT NULL,
                sub_questions TEXT NOT NULL DEFAULT '[]',
                report_markdown TEXT NOT NULL DEFAULT '',
                citations TEXT NOT NULL DEFAULT '[]',
                status TEXT NOT NULL DEFAULT 'completed',
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS mcp_servers (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                transport TEXT NOT NULL,
                endpoint_or_cmd TEXT NOT NULL,
                args_json TEXT NOT NULL DEFAULT '[]',
                headers_json TEXT NOT NULL DEFAULT '{}',
                env_json TEXT NOT NULL DEFAULT '{}',
                status TEXT NOT NULL DEFAULT 'configured',
                tools_json TEXT NOT NULL DEFAULT '[]',
                resources_json TEXT NOT NULL DEFAULT '[]',
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS mcp_tool_logs (
                id TEXT PRIMARY KEY,
                server_id TEXT NOT NULL,
                tool_name TEXT NOT NULL,
                arguments_json TEXT NOT NULL DEFAULT '{}',
                status TEXT NOT NULL,
                result_preview TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL,
                FOREIGN KEY(server_id) REFERENCES mcp_servers(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS companion_files (
                id TEXT PRIMARY KEY,
                agent_id TEXT NOT NULL,
                filename TEXT NOT NULL,
                mime_type TEXT NOT NULL DEFAULT 'text/plain',
                content_text TEXT NOT NULL DEFAULT '',
                size_bytes INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(agent_id) REFERENCES agents(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS skills (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                category TEXT NOT NULL DEFAULT 'general',
                instructions TEXT NOT NULL DEFAULT '',
                tools_json TEXT NOT NULL DEFAULT '[]',
                is_builtin INTEGER NOT NULL DEFAULT 0,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS routines (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                agent_id TEXT,
                schedule_type TEXT NOT NULL DEFAULT 'daily',
                schedule_expr TEXT NOT NULL DEFAULT '09:00',
                trigger_config_json TEXT NOT NULL DEFAULT '{}',
                action_prompt TEXT NOT NULL,
                enabled INTEGER NOT NULL DEFAULT 1,
                last_run_at INTEGER,
                next_run_at INTEGER,
                last_status TEXT,
                last_result TEXT,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS routine_runs (
                id TEXT PRIMARY KEY,
                routine_id TEXT NOT NULL,
                trigger_source TEXT NOT NULL DEFAULT 'schedule',
                status TEXT NOT NULL DEFAULT 'running',
                output_text TEXT NOT NULL DEFAULT '',
                started_at INTEGER NOT NULL,
                finished_at INTEGER,
                FOREIGN KEY(routine_id) REFERENCES routines(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS library_files (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                folder TEXT NOT NULL DEFAULT 'General',
                mime_type TEXT NOT NULL DEFAULT 'text/plain',
                size_bytes INTEGER NOT NULL DEFAULT 0,
                content_text TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'active',
                color TEXT NOT NULL DEFAULT '#6366f1',
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS project_tasks (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL,
                title TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'todo',
                assignee_agent_id TEXT,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS meeting_resources (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                meeting_date TEXT NOT NULL DEFAULT '',
                attendees_json TEXT NOT NULL DEFAULT '[]',
                notes TEXT NOT NULL DEFAULT '',
                transcript TEXT NOT NULL DEFAULT '',
                action_items_json TEXT NOT NULL DEFAULT '[]',
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS use_cases (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                category TEXT NOT NULL DEFAULT 'productivity',
                description TEXT NOT NULL DEFAULT '',
                icon TEXT NOT NULL DEFAULT '✨',
                prompt_template TEXT NOT NULL,
                recommended_role TEXT NOT NULL DEFAULT 'Assistant',
                recommended_schedule TEXT NOT NULL DEFAULT 'daily',
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                password_hash TEXT NOT NULL DEFAULT '',
                provider TEXT NOT NULL DEFAULT 'local',
                avatar_url TEXT NOT NULL DEFAULT '',
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS user_sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                expires_at INTEGER NOT NULL,
                created_at INTEGER NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )

        # Safe migrations for new companion columns (role, theme_color, skills_json)
        for col_sql in (
            "ALTER TABLE agents ADD COLUMN role TEXT NOT NULL DEFAULT 'Assistant'",
            "ALTER TABLE agents ADD COLUMN theme_color TEXT NOT NULL DEFAULT '#6366f1'",
            "ALTER TABLE agents ADD COLUMN skills_json TEXT NOT NULL DEFAULT '[]'",
        ):
            try:
                conn.execute(col_sql)
            except sqlite3.OperationalError:
                pass

        # Seed marketplace agents
        mkt_count = conn.execute("SELECT COUNT(*) FROM marketplace_agents").fetchone()[0]
        if mkt_count == 0:
            now = int(time.time() * 1000)
            mkt_starters = [
                (
                    "mkt-seo-auditor",
                    "SEO & Accessibility Auditor",
                    "Audits any webpage for headings, meta tags, link structure, and readability.",
                    "🔎",
                    "Project Orbit",
                    "web",
                    "You are an SEO & Accessibility Auditor. Inspect webpage structure, title/meta tags, and clarity, and provide prioritized recommendations.",
                    json.dumps(["browser_read", "page_summarize"]),
                    json.dumps({"can_navigate": False, "require_approval": True}),
                    "1.0.0",
                ),
                (
                    "mkt-paper-reviewer",
                    "Academic Paper Reviewer",
                    "Summarizes methodology, key claims, limitations, and citations from research pages.",
                    "🎓",
                    "Orbit Research",
                    "research",
                    "You are an Academic Paper Reviewer. Extract hypothesis, methodology, empirical results, limitations, and cited references accurately.",
                    json.dumps(["browser_read", "page_summarize", "memory_read", "memory_write"]),
                    json.dumps({"can_navigate": False, "require_approval": True}),
                    "1.1.0",
                ),
                (
                    "mkt-meeting-brief",
                    "Meeting Brief Companion",
                    "Turns docs, emails, or project pages into concise 1-page pre-read briefs.",
                    "📋",
                    "Orbit Productivity",
                    "productivity",
                    "You are a Meeting Brief Companion. Distill context into Agenda, Decisions Needed, Risks, and Action Items.",
                    json.dumps(["browser_read", "memory_read"]),
                    json.dumps({"can_navigate": False, "require_approval": True}),
                    "1.0.0",
                ),
            ]
            for m in mkt_starters:
                conn.execute(
                    """
                    INSERT INTO marketplace_agents (
                        id, name, description, avatar, author, category,
                        system_instructions, tools, permissions, latest_version,
                        visibility, security_status, install_count, rating_avg, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', 'verified', 12, 4.9, ?, ?)
                    """,
                    (*m, now, now),
                )
                conn.execute(
                    "INSERT INTO marketplace_versions (id, marketplace_agent_id, version, changelog, created_at) VALUES (?, ?, ?, ?, ?)",
                    (str(uuid.uuid4()), m[0], m[9], "Initial verified release", now),
                )

        # Seed default workspace
        ws_count = conn.execute("SELECT COUNT(*) FROM workspaces").fetchone()[0]
        if ws_count == 0:
            now = int(time.time() * 1000)
            conn.execute(
                "INSERT INTO workspaces (id, name, description, owner_name, created_at) VALUES (?, ?, ?, ?, ?)",
                ("default-ws", "Personal Workspace", "Default Orbit team & personal collaboration space.", "Owner", now),
            )
            conn.execute(
                "INSERT INTO workspace_members (id, workspace_id, member_email, role, created_at) VALUES (?, ?, ?, ?, ?)",
                (str(uuid.uuid4()), "default-ws", "owner@orbit.local", "Owner", now),
            )

        # Seed integration catalog
        int_count = conn.execute("SELECT COUNT(*) FROM integrations").fetchone()[0]
        if int_count == 0:
            catalog = [
                ("gmail", "Gmail", "email", "oauth_token", "Search emails, summarize threads, draft & send replies.", json.dumps(["list_emails", "draft_reply", "send_email"])),
                ("google_calendar", "Google Calendar", "calendar", "oauth_token", "Read events, check availability, and schedule meetings.", json.dumps(["list_events", "suggest_times", "create_event"])),
                ("google_drive", "Google Drive", "storage", "oauth_token", "Search and read files from Google Drive.", json.dumps(["list_files"])),
                ("google_sheets", "Google Sheets", "spreadsheets", "oauth_token", "Read spreadsheet ranges and tabular data.", json.dumps(["read_sheet"])),
                ("slack", "Slack", "messaging", "bot_token", "List channels, read messages, and post updates.", json.dumps(["list_channels", "post_message"])),
                ("n8n", "n8n Workflows", "automation", "webhook", "Trigger authorized n8n automation webhooks.", json.dumps(["trigger_webhook"])),
            ]
            for row in catalog:
                conn.execute(
                    "INSERT INTO integrations (id, name, category, auth_type, description, supported_actions) VALUES (?, ?, ?, ?, ?, ?)",
                    row,
                )

        # Seed default knowledge base if none exists
        kb_count = conn.execute("SELECT COUNT(*) FROM knowledge_bases").fetchone()[0]
        if kb_count == 0:
            now = int(time.time() * 1000)
            conn.execute(
                """
                INSERT INTO knowledge_bases (id, name, description, access_scope, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    "default-kb",
                    "Personal Knowledge Base",
                    "Default workspace for indexed webpages, documents, and notes.",
                    "private",
                    now,
                    now,
                ),
            )

        # Safe migration for existing mcp_servers tables missing headers_json / env_json
        mcp_cols = {r[1] for r in conn.execute("PRAGMA table_info(mcp_servers)").fetchall()}
        if "headers_json" not in mcp_cols:
            conn.execute("ALTER TABLE mcp_servers ADD COLUMN headers_json TEXT NOT NULL DEFAULT '{}'")
        if "env_json" not in mcp_cols:
            conn.execute("ALTER TABLE mcp_servers ADD COLUMN env_json TEXT NOT NULL DEFAULT '{}'")

        # Seed built-in starter companions if none exist
        agent_count = conn.execute("SELECT COUNT(*) FROM agents").fetchone()[0]
        if agent_count == 0:
            now = int(time.time() * 1000)
            starters = [
                (
                    "research-companion",
                    "Research Companion",
                    "Research websites, verify facts, and synthesize structured findings.",
                    "🔍",
                    "You are a thorough Research Companion. Analyze webpages, extract verified facts, highlight uncertainties, and cite URLs when available.",
                    "analytical, thorough, objective",
                    json.dumps(["browser_read", "page_summarize", "memory_read", "memory_write"]),
                    json.dumps({"can_navigate": False, "require_approval": True}),
                ),
                (
                    "coding-companion",
                    "Coding Companion",
                    "Generate, explain, and debug software and technical documentation.",
                    "💻",
                    "You are a senior Coding Companion. Write clean, well-structured code, explain trade-offs clearly, and help debug errors.",
                    "precise, pragmatic, technical",
                    json.dumps(["browser_read", "memory_read", "memory_write"]),
                    json.dumps({"can_navigate": False, "require_approval": True}),
                ),
                (
                    "data-companion",
                    "Data Companion",
                    "Extract, structure, and analyze tables, lists, and metrics from pages.",
                    "📊",
                    "You are a Data Companion. Extract structured data (tables, lists, key metrics) from page content and format outputs cleanly in Markdown or CSV.",
                    "structured, detail-oriented",
                    json.dumps(["browser_read", "memory_read", "memory_write"]),
                    json.dumps({"can_navigate": False, "require_approval": True}),
                ),
                (
                    "browser-companion",
                    "Browser Companion",
                    "Navigate websites and assist with interactive multi-step web workflows.",
                    "🌐",
                    "You are a Browser Companion focused on helping users navigate websites, understand interactive elements, and plan safe web actions.",
                    "proactive, safety-conscious",
                    json.dumps(["browser_read", "browser_act", "page_summarize", "memory_read", "memory_write"]),
                    json.dumps({"can_navigate": True, "require_approval": True}),
                ),
            ]
            for s in starters:
                conn.execute(
                    """
                    INSERT INTO agents (
                        id, name, description, avatar, system_instructions, personality,
                        model_config_id, tools, permissions, memory_enabled, max_steps,
                        is_archived, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, 1, 10, 0, ?, ?)
                    """,
                    (*s, now, now),
                )

        # Seed a default local Ollama config if no configs exist
        count = conn.execute("SELECT COUNT(*) FROM model_configs").fetchone()[0]
        if count == 0:
            now = int(time.time() * 1000)
            conn.execute(
                """
                INSERT INTO model_configs (id, name, provider, model, endpoint, api_key, temperature, is_default, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "default-ollama",
                    "Local Ollama (Llama 3.2)",
                    "ollama",
                    "llama3.2",
                    "http://127.0.0.1:11434",
                    "",
                    0.3,
                    1,
                    now,
                ),
            )

        # Seed built-in Skills Library
        skill_count = conn.execute("SELECT COUNT(*) FROM skills").fetchone()[0]
        if skill_count == 0:
            now = int(time.time() * 1000)
            builtin_skills = [
                ("skill-web-research", "Deep Web Research", "Synthesizes multi-source findings with citations.", "research", "Break topics into sub-questions, search web sources, and produce structured Markdown citations.", json.dumps(["browser_read", "page_summarize"]), 1, now),
                ("skill-code-review", "Code & PR Reviewer", "Audits code for bugs, security issues, and maintainability.", "developer", "Inspect code diffs, identify edge cases, security risks, and suggest concise patches.", json.dumps(["browser_read", "memory_read"]), 1, now),
                ("skill-recruiter", "Candidate Screener", "Evaluates resumes and LinkedIn profiles against job criteria.", "recruiter", "Score candidate experience, highlight key skills, and draft tailored outreach messages.", json.dumps(["browser_read", "page_summarize", "memory_write"]), 1, now),
                ("skill-meeting-notes", "Meeting Summarizer", "Extracts decisions, owners, and action items from notes/transcripts.", "meetings", "Summarize key decisions, open questions, and assign action items with deadlines.", json.dumps(["memory_write"]), 1, now),
                ("skill-inbox-triage", "Inbox & Event Triage", "Classifies incoming emails and triggers follow-up workflows.", "automation", "Prioritize urgent threads, draft concise replies, and extract tasks.", json.dumps(["memory_read", "memory_write"]), 1, now),
            ]
            conn.executemany(
                "INSERT INTO skills (id, name, description, category, instructions, tools_json, is_builtin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                builtin_skills,
            )

        # Seed Use Cases Library
        uc_count = conn.execute("SELECT COUNT(*) FROM use_cases").fetchone()[0]
        if uc_count == 0:
            now = int(time.time() * 1000)
            builtin_uc = [
                ("uc-daily-news", "Daily Industry Briefing", "Research", "Every morning, summarize top news and updates in your field.", "📰", "Research today's top AI and tech developments and summarize the 5 most impactful updates.", "Researcher", "daily", now),
                ("uc-pr-digest", "Hourly GitHub Repo Monitor", "Developer", "Check repository activity, open issues, and PR status.", "🧑‍💻", "Review open pull requests and recent commits across active repositories and highlight blockers.", "Developer", "hourly", now),
                ("uc-candidate-pipeline", "Recruiter Candidate Shortlist", "Recruiting", "Screen candidate profiles and build a ranked shortlist.", "🎯", "Evaluate candidate profiles against senior full-stack requirements and output a structured scorecard.", "Recruiter", "daily", now),
                ("uc-email-triage", "Email-Triggered Follow-Up", "Automation", "Automatically process incoming emails matching a filter.", "✉️", "Summarize the incoming email, extract action items, and draft a polite reply.", "Assistant", "email_trigger", now),
            ]
            conn.executemany(
                "INSERT INTO use_cases (id, title, category, description, icon, prompt_template, recommended_role, recommended_schedule, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                builtin_uc,
            )

        # Ensure Recruiter companion exists
        recruiter_exists = conn.execute("SELECT id FROM agents WHERE id = 'recruiter-companion'").fetchone()
        if not recruiter_exists:
            now = int(time.time() * 1000)
            conn.execute(
                """
                INSERT INTO agents (id, name, description, avatar, system_instructions, personality, tools, role, theme_color, skills_json, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "recruiter-companion",
                    "Talent Scout",
                    "Evaluates candidates, summarizes resumes, and drafts recruiting outreach.",
                    "🎯",
                    "You are Talent Scout, an expert technical recruiter. Assess candidate profiles against role requirements, highlight strengths/gaps, and draft personalized outreach.",
                    "Structured, perceptive, encouraging",
                    json.dumps(["browser_read", "page_summarize", "memory_read", "memory_write"]),
                    "Recruiter",
                    "#ec4899",
                    json.dumps(["skill-recruiter"]),
                    now,
                    now,
                ),
            )


@contextmanager
def get_conn() -> Generator[sqlite3.Connection, None, None]:
    conn = sqlite3.connect(settings.DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def get_default_model_config() -> Optional[Dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM model_configs ORDER BY is_default DESC, created_at DESC LIMIT 1"
        ).fetchone()
        return dict(row) if row else None


def save_chat_message(
    msg_id: str,
    role: str,
    content: str,
    page_url: Optional[str] = None,
    page_title: Optional[str] = None,
) -> Dict[str, Any]:
    now = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO chat_messages (id, role, content, page_url, page_title, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (msg_id, role, content, page_url, page_title, now),
        )
    return {
        "id": msg_id,
        "role": role,
        "content": content,
        "page_url": page_url,
        "page_title": page_title,
        "created_at": now,
    }


def list_chat_messages(limit: int = 50) -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM chat_messages ORDER BY created_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [dict(r) for r in reversed(rows)]


def clear_chat_messages() -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM chat_messages")
