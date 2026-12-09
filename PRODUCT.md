# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
B2B founders, lean sales/GTM teams, and multi-client outbound agencies who need to launch, monitor, and optimize automated cold-email campaigns without managing complex SDR teams or email deliverability infrastructure *(inferred from brief and codebase)*.

## Product Purpose
Outreach 3D is a 24/7 B2B AI outbound platform (inspired by Explee / AutoGTM) that analyzes a company's domain, scores ICP segments, manages campaign lifecycles (`discovery` → `review` → `outreach` → `listening`), runs 90/10 A/B copy testing, monitors mailbox deliverability, and triages hot leads and AI auto-replies — paired with interactive 3D spatial visualization *(inferred from brief and codebase)*.

## Positioning
Combines zero-infrastructure B2B outbound automation (GTM analysis, campaign state machine, 90/10 A/B copy with bounce guard, unified inbox, mailbox health) with interactive 3D market and outreach visualization *(inferred from brief and codebase)*.

## Operating Context
Daily GTM operations inside a desktop web workspace: launching domain analyses, reviewing drafted ICP segments, approving or pausing active campaigns, editing first-email copy, monitoring deliverability across mailbox pools, and reading prospect replies *(inferred from codebase)*.

## Capabilities and Constraints
- Web application built with Next.js (App Router), TypeScript, Tailwind CSS, React Three Fiber (`three`), and Prisma (PostgreSQL schema).
- Interactive 3D visualization (`MarketGlobe3D`) is a user-requested core feature, not optional decoration.
- User explicitly rejected the initial dark obsidian + glowing cyan/indigo "AI-generated" color theme and requested a real-world, production-grade visual system.
- Working product name: **Outreach 3D** *(inferred, open to rename)*.

## Evidence on Hand
- Current campaign metrics, inbox replies, mailbox stats, and GTM analysis output are **synthetic demonstration data** until live PostgreSQL persistence, LLM scraping, and email sending are connected in Phase 2+.
- No real customer testimonials, logos, or verified production benchmarks exist yet; future work must not fabricate them.

## Product Principles
1. **Operational clarity over sci-fi chrome:** Every status, budget, and deliverability signal must be scannable at a glance during daily sales operations.
2. **Spatial 3D with real utility:** The 3D viewport must encode live market geography and campaign activity clearly rather than acting as decorative neon filler.
3. **Human-in-the-loop control:** Autonomous features (Autopilot, AI Auto-Reply, 90/10 A/B) always expose clear state, guardrails, and manual override.
