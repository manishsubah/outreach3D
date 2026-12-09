# Outreach 3D — AI B2B Outbound Platform Plan

## Vision
An autonomous 24/7 B2B AI outbound platform (inspired by Explee / AutoGTM) featuring an interactive **3D spatial UI** powered by React Three Fiber & Three.js.

## Architecture

### 1. 3D Spatial Frontend (`src/components/three/`)
- **Interactive 3D Global Market Sphere (`MarketGlobe3D.tsx`):**
  - Wireframe + glowing particle globe with animated outreach arcs connecting sending hubs to target buyer markets.
  - Real-time pulsing ICP nodes colored by campaign status (`outreach`, `review`, `discovery`).
  - Smooth pointer-reactive orbital camera with `prefers-reduced-motion` fallback.
- **Spatial Glassmorphic Command Center (`src/app/page.tsx`):**
  - Domain GTM Analyzer bar: enter any domain to run an AI GTM analysis and generate scored ICP segments + draft campaigns.
  - Campaign State Machine board (`discovery` → `review` → `outreach` → `listening`) with live Start/Stop/Approve controls.
  - **My Copy (90/10 A/B)** editor with automatic bounce-rate circuit breaker indicator.
  - **Unified Inbox & Hot Leads** panel with AI Auto-Reply toggle and demo booking badges.
  - **Mailbox Pool & Deliverability** monitor (SPF/DKIM/DMARC, 97% inbox rate, warmup status).
  - **Autopilot & Budget Guardrails** (daily budget, monthly UTC cap, $0.04/email pay-as-you-go ledger).

### 2. Full-Stack Backend & Database (`prisma/schema.prisma`, `src/app/api/`)
- **PostgreSQL + Prisma ORM:** `Organization`, `Project`, `Campaign`, `Lead`, `EmailMessage`, `Mailbox`.
- **API Routes:**
  - `POST /api/gtm/analyze` — Analyzes a target domain and returns scored ICP segments, value prop, and draft campaigns.
  - `GET/POST /api/campaigns` — List and manage campaigns + lifecycle transitions.
- **Pluggable External Integrations (Phase 2+):**
  - Lead Data Providers: CSV upload, Apollo, Hunter, PDL, or Explee API.
  - LLM Providers: OpenAI / Anthropic for deep website scraping, personalization, and reply triage.
  - Email Infrastructure: Multi-mailbox SMTP rotation + Resend/Postmark + inbound webhooks.
  - Background Queues: BullMQ + Redis for paced sending, warmup ramps, and Autopilot budget optimization.
  - Developer Ecosystem: Public REST API with `Idempotency-Key` + Streamable HTTP MCP server.

## Phased Roadmap
- **Phase 1 (Current):** Project setup, Prisma schema, `/api/gtm/analyze` endpoint, and interactive 3D UI MVP.
- **Phase 2:** Connect live PostgreSQL, authentication, real website scraping + LLM GTM analysis.
- **Phase 3:** Lead sourcing/enrichment, CSV import, 90/10 A/B copy engine, and BullMQ email sending.
- **Phase 4:** Unified Inbox sync, AI Auto-Reply, Autopilot optimizer, webhooks, and MCP server.
