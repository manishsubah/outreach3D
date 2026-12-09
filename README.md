# Outreach 3D

**Outreach 3D** is an AI-powered B2B outbound sales workspace with an interactive 3D market globe. It helps you turn a company website into target customer segments, verified leads, personalized cold emails, and booked demos — all from one calm, easy-to-scan dashboard.

---

## Why This Project Is Useful

Finding B2B clients normally means juggling four or five different tools: one to research companies, one to find emails, one to warm up mailboxes, one to send campaigns, and another to track replies.

Outreach 3D brings that entire workflow into one place so that:
- **Founders** can start reaching out to potential buyers in minutes without hiring a sales team.
- **Small sales & GTM teams** can see every campaign, cost per lead, and hot reply at a glance.
- **Agencies** can manage multiple client domains, test email copy safely, and keep deliverability healthy.

---

## Key Features

- **Domain GTM Analyzer** — Enter any company website (like `stripe.com` or your own site). The app reads the site, summarizes what the business sells, and drafts target buyer segments (ICP campaigns) with fit scores.
- **Interactive 3D Market Globe** — A matte-porcelain 3D globe you can drag and rotate to see active outreach territories, booked demos, and campaigns in review.
- **Campaign Lifecycle Ledger** — Move campaigns cleanly through **Discovery → In review → Sending → Paused**, create custom campaigns, and send email batches while tracking your credit balance (`$0.04` per email).
- **Leads & CSV Import** — Paste or upload CSV rows (`Name, Company, Role, Email`) into any campaign. Invalid emails and duplicates are filtered out automatically.
- **First Email & 90/10 A/B Testing** — Choose between **AI written** emails or **My copy, 90/10** (where 90% of leads get your template with variables like `{{first_name}}` and `{{company_name}}`, and 10% get AI copy as a control group).
- **Replies & Demo Booking** — Read prospect replies, let AI auto-reply handle follow-ups, or type a manual reply and mark a lead as **Demo booked**.
- **Mailbox Pool & Deliverability** — Track your own and shared sending mailboxes, daily caps, warmup status, and inbox placement rate.
- **Built-in 4-Step Quick Guide** — A live checklist in the sidebar walks you through your first campaign so it’s easy to use even if cold outreach is new to you.

---

## How to Use It (Step-by-Step)

1. **Analyze your domain:** Type a company domain at the top of the page and click **Run GTM analysis**.
2. **Review & approve a campaign:** Click **Approve** on any `In review` campaign (or click **+ New campaign** to create your own).
3. **Add leads:** Open the **Leads & CSV** tab and import your contacts.
4. **Customize your first email:** Open the **First email** tab, edit your subject/body, and click **Save copy**.
5. **Send & track replies:** Go back to **Campaigns**, click **Send batch** to simulate/run outreach, and check the **Replies** tab to respond and book demos.

---

## Getting Started Locally

### Prerequisites
- **Node.js 20+** and **npm**

### Setup
```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
cp .env.example .env

# 3. Initialize the local SQLite database
npx prisma db push

# 4. Start the development server
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser. The app automatically seeds sample data on first launch so you can explore everything right away, and all your changes are saved locally in `prisma/dev.db`.

---

## Connecting Real AI & Email Services (Optional)

Outreach 3D works locally out of the box with no API keys required. When you are ready to use it in a live production environment, update your `.env` file:

- `OPENAI_API_KEY` — Enables live LLM research and personalized email drafting.
- `RESEND_API_KEY` — Enables real outbound email delivery.
- `APP_API_SECRET` — Protects all `/api/*` endpoints with Bearer token authentication before deploying publicly.
- `DATABASE_URL` — Switch from SQLite (`file:./dev.db`) to a managed PostgreSQL database for production.

---

## Tech Stack

- **Frontend & 3D:** Next.js (App Router), React, TypeScript, Tailwind CSS, Three.js (`@react-three/fiber`, `@react-three/drei`)
- **Backend & Validation:** Next.js Route Handlers, Zod
- **Database:** Prisma ORM + SQLite (local) / PostgreSQL (production)

---

## Security & Hygiene

- Sensitive files (`.env`, `prisma/*.db`, certificates, and local runtime artifacts) are excluded from Git via `.gitignore`.
- Domain analysis includes SSRF protection (blocking `localhost`, private networks, and cloud metadata IPs).
- API routes enforce organization ownership checks, atomic credit deductions, CSV formula-injection sanitization, and standard HTTP security headers.
