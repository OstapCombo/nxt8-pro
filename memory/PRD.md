# NXT8.pro — PRD

## Original Problem Statement
Build "NXT8.pro", a multi-language corporate AI platform for business growth with 8 specialized AI agents.
- Support for 8 languages via text and voice (EN, RU, ES, FR, DE, ZH, JA, AR)
- Voice assistants (STT and TTS)
- AI mentors for employee onboarding and AI-Index scoring system
- Orchestrator "Zeus" that delegates tasks to agents
- Monetization with tiered pricing ($8–$88)
- 3-tier hierarchy: Boss → Managers → Employees
- Personal voice mentor/assistant for managers and boss
- Default language: English

## Tech Stack
- Frontend: React + TailwindCSS + Chart.js (responsive, terminal-style mobile UI)
- Backend: FastAPI + MongoDB (Motor)
- AI Chat: OpenRouter API (Claude Sonnet 4.5)
- TTS: Fish Audio API (Brad Pitt voice)
- STT: OpenAI Whisper via emergentintegrations (Emergent LLM Key)
- Auth: JWT + bcrypt

## 8 AI Agents (Visible)
1. **Zeus** — Coordinator: accepts tasks, breaks into steps, distributes among agents
2. **Socrates** — Performance AI / Mentor: analyzes employee actions, suggests improvements, micro-tasks
3. **Plutus** — Finance AI / CFO: manages finances, documents, taxes, ROI analysis
4. **Hermes** — Operations AI / COO: controls processes, deadlines, department coordination
5. **Themis** — Legal AI: contract review, risk assessment, compliance
6. **Athena** — Data Analyst AI: data analysis, forecasts, anomalies, growth points
7. **Aphrodite** — Marketing AI: marketing/ad management, creative generation, campaign optimization
8. **Astrea** — HR AI: employee management, scoring, rankings, bonuses, performance

## Hidden Agents (Under the Hood)
- Cerberus (Security), Hephaestus (Process Engineer), Clio (Archivist), Steve (Executive Agent)

## What's Implemented

### Phase 0: Core Platform
- [x] Full responsive design (mobile dark navy + desktop dark)
- [x] Mobile: 5-tab bottom nav (HOME/CMD/AGENTS/MAP or TEAM/ALERTS)
- [x] CMD Tab: Full chat with AI agents (agent selector, messages)
- [x] Task CRUD: Create (with priority), mark done, delete tasks
- [x] AI chat via OpenRouter (Claude Sonnet 4.5)
- [x] TTS via Fish Audio (Brad Pitt voice) — play button on each response
- [x] STT via OpenAI Whisper — microphone button in CMD chat
- [x] Guest mode: Dashboard opens without login
- [x] Auth via burger menu (JWT + bcrypt)

### Phase 1: Hierarchy + Design
- [x] NXT8 Design System — terminal-style with animations, glow effects, Chart.js
- [x] 3-Tier Role System: Boss / Manager / Employee
- [x] Company System: Create company, invite code, join by code
- [x] Business Templates: 8 types (IT, Manufacturing, Retail, Services, Startup, Finance, Healthcare, Education)
- [x] Role Permissions: Agent access, mentor type, management rights
- [x] Zeus Orchestrator Enhancement: Role-aware routing, business context injection
- [x] Socrates Mentor Enhancement: Text mentor for employees, voice mentor+assistant for managers/boss

### Phase 1.5: NXT8 Rebranding (Feb 2026)
- [x] Rebranded NXT.COACH → NXT8.pro throughout codebase
- [x] Reduced visible agents from 11 to 8 (rest hidden under the hood)
- [x] Default language changed to English
- [x] Updated pricing: Start $8, Voice $18, Manager $28, Boss $48, Owner $88

### Phase 1.6–1.8: UI Polish + Voice Mentor (Feb 2026)
- [x] Fixed header + ticker, burger menu style, ticker uppercase
- [x] Task detail panel with assigner/executors hierarchy
- [x] Voice Mentor: Pulsing FAB, full STT→AI→TTS flow, Socrates persona

### Phase 2.0: Refactoring + Hierarchy Frontend (Feb 2026)
- [x] **REFACTORED** MobileHome.js (980 lines → ~100 lines orchestrator + 8 component files)
- [x] Components: HomeTab, CmdTab, AgentsTab, MapTab, AlertsTab, TeamTab, BottomNav, VoiceMentor
- [x] Multi-step registration: Step 1 (info) → Step 2 (role: Boss/Employee) → Step 3 (company/invite)
- [x] Boss creates company: name + business type selection (8 types grid)
- [x] Employee joins with invite code
- [x] TEAM tab (replaces MAP for authenticated users with company)
- [x] Boss Dashboard: company info, invite code (copy), member stats, member list
- [x] Role management: Boss can change member roles (edit button → role selector)
- [x] Role badges in burger menu and team list
- [x] Step indicator in registration flow

## Architecture
```
Backend: /app/backend/
  server.py          — FastAPI server (Auth, Tasks, Chat, Company, STT, TTS)
  agents.py          — 8 visible + 4 hidden AI agents, VISIBLE_AGENTS list
  business_templates.py — 8 business templates, role permissions, subscription tiers
Frontend: /app/frontend/src/
  App.js → Dashboard.js → MobileHome.js (mobile) + panels (desktop)
  components/mobile/  — Refactored: HomeTab, CmdTab, AgentsTab, MapTab, AlertsTab, TeamTab, BottomNav, VoiceMentor, constants, NIcon
  components/         — BurgerMenu (multi-step registration), ChatBot, MarqueeTicker, LeftPanel, CenterPanel, RightPanel
  context/AuthContext.js — register() accepts full body with role/company data
```

## API Endpoints
- Auth: POST /api/auth/login, /register, /logout, /refresh, GET /me
- Chat: POST /api/chat, GET /api/chat/history/{agent}
- Tasks: GET/POST /api/tasks, PUT/DELETE /api/tasks/{id}
- TTS: POST /api/tts
- STT: POST /api/stt
- Company: POST /api/company, GET /api/company, POST /api/company/join
- Company Members: GET /api/company/members, PUT /api/company/members/{email}/role
- Templates: GET /api/business-templates, GET /api/subscription-tiers
- Voice Mentor: POST /api/voice-mentor/chat
- Other: GET /api/agents, /api/demo, /api/dashboard, /api/notifications

## Subscription Tiers
| Tier | Price | Voice | Agents |
|------|-------|-------|--------|
| Start | $8 | No | 3 |
| Voice | $18 | Yes | 6 |
| Manager | $28 | Yes | 8 |
| Boss | $48 | Yes | 8 |
| Owner | $88 | Yes | 8 |

## DB Schema
- users: {email, full_name, role, hashed_password, company_id, ai_index, streak_days, subscription_tier, language}
- companies: {id, name, business_type, owner_id, invite_code, member_count}
- tasks: {id, user_id, title, priority, status, amount, created_at}
- chat_messages: {user_id, agent_name, session_id, role, content, created_at}
- agent_usage: {user_id, agent_name, created_at}

## Execution Plan

### Phase 2.1 — Multi-language (8 languages)
- [x] i18n system with translations for EN, RU, ES, FR, DE, ZH, JA, AR
- [x] Language selector in burger menu (persisted in localStorage)
- [x] All UI strings translated: nav, tasks, chart, team, registration, auth
- [x] AI agent system prompts already language-aware ("respond in user's language")

### Phase 2.2 — Real AI-Index + Scoring (Feb 2026)
- [x] Real AI-Index calculation based on: agent interactions, tasks completed, agent diversity, streak
- [x] Formula: base(2) + interactions(0-2) + tasks(0-2) + diversity(0-2) + streak(0-2) = 0-10
- [x] 7-day history from real agent_usage data
- [x] Streak calculated from consecutive active days
- [x] Index auto-updates on dashboard load and persists to DB
- [x] Free tier rule: Manager/Boss $0 when company has 100+ members

### Phase 2.3 — Zeus Orchestration Enhancement
- [ ] Multi-agent workflow: Zeus routes to real agents
- [ ] Voice Mentor expanded to full assistant

### Phase 3 (Future)
- [ ] Stripe subscriptions ($8-$88)
- [ ] Document embedding & vector search (Knowledge Base)
- [ ] MAP tab — workflow visualization
- [ ] CRM Integrations: AmoCRM, Bitrix24, 1C, Salesforce
