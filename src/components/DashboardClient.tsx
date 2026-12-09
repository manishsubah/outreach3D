"use client";

import React, { useEffect, useId, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Moon, Pause, Play, Plus, Send, Sun, Upload } from "lucide-react";

const MarketGlobe3D = dynamic(() => import("@/components/three/MarketGlobe3D"), {
  ssr: false,
  loading: () => <div className="h-full w-full rounded-md bg-[#ece8e0]" aria-hidden="true" />,
});

type CampaignStatus = "discovery" | "review" | "outreach" | "listening";

interface MessageItem {
  id: string;
  direction: string;
  subject: string;
  body: string;
  copyVariant: string;
  sentAt: string;
}

interface LeadItem {
  id: string;
  campaignId: string;
  fullName: string;
  role: string;
  companyName: string;
  companyDomain: string;
  email: string;
  fitScore: number;
  status: string;
  messages: MessageItem[];
}

interface CampaignItem {
  id: string;
  name: string;
  status: CampaignStatus;
  fitScore: number;
  costPerLeadUsd: number;
  emailsSent: number;
  warmLeadsCount: number;
  meetingsBooked: number;
  dailyLimitUsd: number;
  offer: string | null;
  sampleEmail: string | null;
  copyMode: "instructions" | "my_copy";
  customSubject: string;
  customBody: string;
  leads: LeadItem[];
}

interface MailboxItem {
  id: string;
  address: string;
  type: string;
  status: string;
  inboxRate: number;
  dailySent: number;
  dailyCap: number;
}

interface ProjectData {
  id: string;
  domain: string;
  businessSummary: string | null;
  dailyBudgetUsd: number;
  autopilotEnabled: boolean;
  autoReplyEnabled: boolean;
  campaigns: CampaignItem[];
  mailboxes: MailboxItem[];
}

const STATUS_META: Record<CampaignStatus, { label: string; tone: string }> = {
  discovery: { label: "Discovery", tone: "bg-cobalt-soft text-cobalt" },
  review: { label: "In review", tone: "bg-amber-soft text-amber" },
  outreach: { label: "Sending", tone: "bg-sage-soft text-sage" },
  listening: { label: "Paused", tone: "bg-line text-ink-2" },
};

const NEXT_ACTION: Record<
  CampaignStatus,
  { label: string; next: CampaignStatus; icon: "play" | "check" | "pause" }
> = {
  discovery: { label: "Start sourcing", next: "review", icon: "play" },
  review: { label: "Approve", next: "outreach", icon: "check" },
  outreach: { label: "Pause", next: "listening", icon: "pause" },
  listening: { label: "Resume", next: "outreach", icon: "play" },
};

type Tab = "campaigns" | "leads" | "copy" | "replies" | "mailboxes";

const TABS: { id: Tab; label: string }[] = [
  { id: "campaigns", label: "Campaigns" },
  { id: "leads", label: "Leads & CSV" },
  { id: "copy", label: "First email" },
  { id: "replies", label: "Replies" },
  { id: "mailboxes", label: "Mailboxes" },
];

function ActionIcon({ icon }: { icon: "play" | "check" | "pause" }) {
  const common = { className: "h-3.5 w-3.5", "aria-hidden": true as const };
  if (icon === "play") return <Play {...common} />;
  if (icon === "check") return <Check {...common} />;
  return <Pause {...common} />;
}

function Switch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink-2"
    >
      <span
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
          checked ? "bg-sage" : "bg-line-strong"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </span>
      <span>
        {label}: <span className="font-semibold text-ink">{checked ? "On" : "Off"}</span>
      </span>
    </button>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm text-ink-3">{label}</dt>
      <dd className={`mt-1 font-serif text-3xl tabular-nums ${tone ?? "text-ink"}`}>{value}</dd>
    </div>
  );
}

export default function DashboardClient() {
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [creditBalance, setCreditBalance] = useState(30.0);
  const [project, setProject] = useState<ProjectData | null>(null);
  const [domainInput, setDomainInput] = useState("larksilk.com");
  const [analyzing, setAnalyzing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("campaigns");
  const [selectedId, setSelectedId] = useState<string>("");

  // Create campaign form
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [newCampName, setNewCampName] = useState("");
  const [newCampOffer, setNewCampOffer] = useState("");

  // CSV import form
  const [csvText, setCsvText] = useState(
    "Name, Company, Role, Email\nPriya Nair, Horizon Events, Founder, priya@horizonevents.co\nLiam Walsh, Crestline Hotels, Operations Lead, liam@crestlinehotels.com"
  );

  // Copy editor state
  const [copyMode, setCopyMode] = useState<"instructions" | "my_copy">("my_copy");
  const [customSubject, setCustomSubject] = useState("");
  const [customBody, setCustomBody] = useState("");
  const [savingCopy, setSavingCopy] = useState(false);

  // Manual reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Add mailbox state
  const [newMailboxEmail, setNewMailboxEmail] = useState("");

  const domainId = useId();
  const tabPanelId = useId();

  async function loadWorkspace() {
    try {
      const res = await fetch("/api/workspace");
      if (!res.ok) return;
      const data = await res.json();
      setCreditBalance(data.organization.creditBalance);
      setProject(data.project);
      setDomainInput(data.project.domain);
      const first = data.project.campaigns[0];
      if (first) {
        setSelectedId((prev) => prev || first.id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = window.localStorage.getItem("outreach3d-theme");
    if (saved === "dark" || saved === "light") {
      setTheme(saved);
      document.documentElement.dataset.theme = saved;
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
      document.documentElement.dataset.theme = "dark";
    }
    loadWorkspace();
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("outreach3d-theme", next);
  }

  const campaigns = project?.campaigns ?? [];
  const selected = campaigns.find((c) => c.id === selectedId) ?? campaigns[0] ?? null;

  useEffect(() => {
    if (selected) {
      setCopyMode(selected.copyMode === "instructions" ? "instructions" : "my_copy");
      setCustomSubject(selected.customSubject);
      setCustomBody(selected.customBody);
    }
  }, [selected?.id]);

  const allLeads = campaigns.flatMap((c) =>
    c.leads.map((l) => ({ ...l, campaignName: c.name }))
  );
  const replyThreads = allLeads.filter((l) => l.messages.length > 0);

  const totals = campaigns.reduce(
    (acc, c) => ({
      sent: acc.sent + c.emailsSent,
      warm: acc.warm + c.warmLeadsCount,
      meetings: acc.meetings + c.meetingsBooked,
    }),
    { sent: 0, warm: 0, meetings: 0 }
  );

  function flash(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  }

  async function handleAnalyze(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const domain = domainInput.trim();
    if (!domain) return;
    setAnalyzing(true);
    try {
      const res = await fetch("/api/gtm/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setProject(data.project);
      setSelectedId(data.project.campaigns[0]?.id ?? "");
      setTab("campaigns");
      flash(`Analyzed ${data.project.domain} and saved ${data.project.campaigns.length} draft campaigns.`);
    } catch {
      flash("Analysis failed. Check the domain and try again.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function toggleProjectSetting(field: "autopilotEnabled" | "autoReplyEnabled", value: boolean) {
    if (!project) return;
    setProject({ ...project, [field]: value });
    await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, [field]: value }),
    });
  }

  async function advanceCampaign(id: string, next: CampaignStatus) {
    const res = await fetch(`/api/campaigns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      const { campaign } = await res.json();
      setProject((prev) =>
        prev
          ? { ...prev, campaigns: prev.campaigns.map((c) => (c.id === id ? campaign : c)) }
          : prev
      );
      flash(`Campaign updated to ${STATUS_META[next].label}.`);
    }
  }

  async function sendBatch(id: string) {
    const res = await fetch(`/api/campaigns/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send_batch" }),
    });
    if (res.ok) {
      const data = await res.json();
      setCreditBalance(data.creditBalance);
      setProject((prev) =>
        prev
          ? { ...prev, campaigns: prev.campaigns.map((c) => (c.id === id ? data.campaign : c)) }
          : prev
      );
      flash(`Sent ${data.sentCount} emails ($${data.costUsd.toFixed(2)} deducted from credits).`);
    }
  }

  async function handleCreateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!project || !newCampName.trim()) return;
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: project.id,
        name: newCampName.trim(),
        offer: newCampOffer.trim(),
      }),
    });
    if (res.ok) {
      const { campaign } = await res.json();
      setProject({ ...project, campaigns: [...project.campaigns, campaign] });
      setSelectedId(campaign.id);
      setNewCampName("");
      setNewCampOffer("");
      setShowNewCampaign(false);
      flash(`Created campaign "${campaign.name}".`);
    }
  }

  async function handleImportCsv(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch(`/api/campaigns/${selected.id}/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csvText }),
    });
    const data = await res.json();
    if (res.ok) {
      setProject((prev) =>
        prev
          ? {
              ...prev,
              campaigns: prev.campaigns.map((c) =>
                c.id === selected.id ? { ...c, leads: data.leads } : c
              ),
            }
          : prev
      );
      flash(`Imported ${data.importedCount} verified leads into "${selected.name}".`);
    } else {
      flash(data.error || "Import failed.");
    }
  }

  async function handleSaveCopy() {
    if (!selected) return;
    setSavingCopy(true);
    try {
      const res = await fetch(`/api/campaigns/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ copyMode, customSubject, customBody }),
      });
      if (res.ok) {
        const { campaign } = await res.json();
        setProject((prev) =>
          prev
            ? { ...prev, campaigns: prev.campaigns.map((c) => (c.id === selected.id ? campaign : c)) }
            : prev
        );
        flash(`Saved ${copyMode === "my_copy" ? "My copy (90/10)" : "AI written"} settings.`);
      }
    } finally {
      setSavingCopy(false);
    }
  }

  async function handleSendReply(leadId: string, markBooked = false) {
    const body = (replyDrafts[leadId] || "").trim();
    if (!body) return;
    const res = await fetch("/api/replies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, body, markBooked }),
    });
    if (res.ok) {
      setReplyDrafts((prev) => ({ ...prev, [leadId]: "" }));
      await loadWorkspace();
      flash(markBooked ? "Reply sent and demo marked booked." : "Manual reply sent.");
    }
  }

  async function handleAddMailbox(e: React.FormEvent) {
    e.preventDefault();
    if (!project || !newMailboxEmail.trim()) return;
    const res = await fetch("/api/mailboxes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, address: newMailboxEmail.trim(), type: "Own" }),
    });
    const data = await res.json();
    if (res.ok) {
      setProject({ ...project, mailboxes: [...project.mailboxes, data.mailbox] });
      setNewMailboxEmail("");
      flash(`Added mailbox ${data.mailbox.address} (7-day warmup started).`);
    } else {
      flash(data.error || "Could not add mailbox.");
    }
  }

  if (loading || !project) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ground text-sm text-ink-2">
        Loading workspace...
      </div>
    );
  }

  const step1Done = Boolean(project.domain);
  const step2Done = campaigns.some((c) => c.status === "outreach");
  const step3Done = allLeads.length > 0;
  const step4Done = totals.sent > 0;

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="flex flex-col justify-between gap-8 bg-rail px-6 py-6 text-rail-ink lg:w-64 lg:shrink-0 lg:px-6 lg:py-8">
        <div className="space-y-8">
          <div>
            <p className="font-serif text-xl tracking-tight">Outreach 3D</p>
            <p className="mt-1 text-sm text-rail-muted">
              Project <span className="text-rail-ink">{project.domain}</span>
            </p>
          </div>

          <div className="border-t border-rail-line pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-rail-muted">How to use</p>
            <ol className="mt-3 space-y-2.5 text-sm">
              {[
                { label: "1. Analyze your domain", done: step1Done },
                { label: "2. Approve a campaign", done: step2Done },
                { label: "3. Import leads & copy", done: step3Done },
                { label: "4. Send batch & check replies", done: step4Done },
              ].map((s) => (
                <li key={s.label} className="flex items-center gap-2 text-rail-ink">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                      s.done ? "bg-sage text-white" : "border border-rail-muted text-rail-muted"
                    }`}
                  >
                    {s.done ? "✓" : ""}
                  </span>
                  <span className={s.done ? "text-rail-ink" : "text-rail-muted"}>{s.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="border-t border-rail-line pt-5">
          <p className="text-sm text-rail-muted">Credit balance</p>
          <p className="mt-1 font-serif text-3xl tabular-nums">${creditBalance.toFixed(2)}</p>
          <p className="mt-1 text-sm text-rail-muted">$0.04 per email · SQLite saved</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-b border-line bg-surface px-6 py-4 lg:px-8">
          <form onSubmit={handleAnalyze} className="flex flex-wrap items-center gap-3">
            <label htmlFor={domainId} className="text-sm font-medium text-ink-2">
              Company domain
            </label>
            <input
              id={domainId}
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              className="h-10 w-60 rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-3"
              placeholder="example.com"
              autoComplete="off"
            />
            <button
              type="submit"
              disabled={analyzing}
              aria-busy={analyzing}
              className="h-10 cursor-pointer rounded-md bg-cobalt px-4 text-sm font-semibold text-white transition-colors hover:bg-cobalt-deep disabled:cursor-wait disabled:opacity-60"
            >
              {analyzing ? "Analyzing" : "Run GTM analysis"}
            </button>
          </form>
          <div className="flex flex-wrap items-center gap-5">
            <Switch
              label="Autopilot"
              checked={project.autopilotEnabled}
              onChange={(v) => toggleProjectSetting("autopilotEnabled", v)}
            />
            <Switch
              label="Auto-reply"
              checked={project.autoReplyEnabled}
              onChange={(v) => toggleProjectSetting("autoReplyEnabled", v)}
            />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:border-cobalt hover:text-cobalt"
            >
              {theme === "light" ? (
                <>
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  Dark
                </>
              ) : (
                <>
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  Light
                </>
              )}
            </button>
          </div>
        </header>

        {notice && (
          <div role="status" className="border-b border-line bg-cobalt-soft px-6 py-2.5 text-sm font-medium text-cobalt lg:px-8">
            {notice}
          </div>
        )}

        <main className="space-y-7 px-6 py-7 lg:px-8">
          <dl className="grid grid-cols-1 divide-y divide-line rounded-md border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Stat label="Emails sent" value={totals.sent} />
            <Stat label="Warm leads" value={totals.warm} tone="text-sage" />
            <Stat label="Demos booked" value={totals.meetings} tone="text-cobalt" />
          </dl>

          <div role="tablist" aria-label="Workspace sections" className="flex gap-1 overflow-x-auto border-b border-line">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`${tabPanelId}-${t.id}`}
                  aria-selected={active}
                  aria-controls={`${tabPanelId}-panel`}
                  onClick={() => setTab(t.id)}
                  className={`-mb-px cursor-pointer whitespace-nowrap border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors ${
                    active ? "border-cobalt text-ink" : "border-transparent text-ink-3 hover:text-ink"
                  }`}
                >
                  {t.label}
                  {t.id === "replies" && replyThreads.length > 0 ? ` (${replyThreads.length})` : ""}
                </button>
              );
            })}
          </div>

          <div role="tabpanel" id={`${tabPanelId}-panel`} aria-labelledby={`${tabPanelId}-${tab}`}>
            {tab === "campaigns" && (
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
                <div className="min-w-0 space-y-6">
                  <section aria-labelledby="ledger-title" className="rounded-md border border-line bg-surface">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
                      <div>
                        <h2 id="ledger-title" className="font-serif text-xl">
                          Campaign ledger
                        </h2>
                        <p className="text-sm text-ink-3">
                          {project.domain} · {campaigns.length} segments
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowNewCampaign((v) => !v)}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink hover:border-cobalt hover:text-cobalt"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        New campaign
                      </button>
                    </div>

                    {showNewCampaign && (
                      <form onSubmit={handleCreateCampaign} className="flex flex-wrap gap-3 border-b border-line bg-ground px-5 py-4">
                        <input
                          value={newCampName}
                          onChange={(e) => setNewCampName(e.target.value)}
                          placeholder="Target segment (e.g. SaaS CTOs in UK)"
                          className="h-9 min-w-[220px] flex-1 rounded-md border border-line-strong bg-surface px-3 text-sm"
                          required
                        />
                        <input
                          value={newCampOffer}
                          onChange={(e) => setNewCampOffer(e.target.value)}
                          placeholder="Core offer (optional)"
                          className="h-9 min-w-[200px] flex-1 rounded-md border border-line-strong bg-surface px-3 text-sm"
                        />
                        <button
                          type="submit"
                          className="h-9 cursor-pointer rounded-md bg-cobalt px-4 text-sm font-semibold text-white hover:bg-cobalt-deep"
                        >
                          Create
                        </button>
                      </form>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[660px] border-collapse text-sm tabular-nums">
                        <thead>
                          <tr className="text-left text-ink-3">
                            <th scope="col" className="px-5 py-3 font-medium">Segment</th>
                            <th scope="col" className="px-3 py-3 text-right font-medium">Fit</th>
                            <th scope="col" className="px-3 py-3 text-right font-medium">Sent</th>
                            <th scope="col" className="whitespace-nowrap px-3 py-3 text-right font-medium">Cost per lead</th>
                            <th scope="col" className="px-3 py-3 font-medium">Status</th>
                            <th scope="col" className="px-5 py-3 text-right font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {campaigns.map((c) => {
                            const isSelected = selected?.id === c.id;
                            const action = NEXT_ACTION[c.status];
                            const meta = STATUS_META[c.status];
                            return (
                              <tr key={c.id} className={`border-t border-line ${isSelected ? "bg-cobalt-soft/60" : ""}`}>
                                <td className="px-5 py-3.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedId(c.id)}
                                    aria-pressed={isSelected}
                                    className="cursor-pointer text-left font-semibold text-ink hover:text-cobalt"
                                  >
                                    {c.name}
                                  </button>
                                  <p className="mt-0.5 text-xs text-ink-3">
                                    {c.leads.length} leads · {c.warmLeadsCount} warm · {c.meetingsBooked} booked
                                  </p>
                                </td>
                                <td className="px-3 py-3.5 text-right">{c.fitScore}%</td>
                                <td className="px-3 py-3.5 text-right">{c.emailsSent}</td>
                                <td className="px-3 py-3.5 text-right">${c.costPerLeadUsd.toFixed(2)}</td>
                                <td className="px-3 py-3.5">
                                  <span className={`inline-flex whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${meta.tone}`}>
                                    {meta.label}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    {c.status === "outreach" && (
                                      <button
                                        type="button"
                                        onClick={() => sendBatch(c.id)}
                                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md bg-cobalt px-2.5 text-xs font-semibold text-white hover:bg-cobalt-deep"
                                      >
                                        <Send className="h-3 w-3" aria-hidden="true" />
                                        Send batch
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => advanceCampaign(c.id, action.next)}
                                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-cobalt hover:text-cobalt"
                                    >
                                      <ActionIcon icon={action.icon} />
                                      {action.label}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {selected && (
                    <section aria-labelledby="draft-title" className="rounded-md border border-line bg-surface p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 id="draft-title" className="font-serif text-xl">
                          First-email draft · {selected.name}
                        </h2>
                        <p className="text-sm text-ink-3">
                          Daily limit ${selected.dailyLimitUsd} · Offer: {selected.offer}
                        </p>
                      </div>
                      <p className="mt-4 rounded-md bg-ground p-4 text-[15px] leading-relaxed text-ink-2">
                        {selected.sampleEmail}
                      </p>
                    </section>
                  )}
                </div>

                <section aria-labelledby="reach-title" className="flex min-h-[420px] flex-col rounded-md border border-line bg-surface p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 id="reach-title" className="font-serif text-xl">
                      Market reach
                    </h2>
                    <p className="text-sm text-ink-3">Drag to rotate</p>
                  </div>
                  <div className="my-4 min-h-[320px] flex-1 overflow-hidden rounded-md border border-line bg-ground">
                    <MarketGlobe3D theme={theme} />
                  </div>
                  <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-2">
                    <li className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-cobalt" aria-hidden="true" /> Sending
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-sage" aria-hidden="true" /> Demo booked
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber" aria-hidden="true" /> In review
                    </li>
                  </ul>
                </section>
              </div>
            )}

            {tab === "leads" && selected && (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <section className="rounded-md border border-line bg-surface">
                  <div className="border-b border-line px-5 py-4">
                    <h2 className="font-serif text-xl">Leads in {selected.name}</h2>
                    <p className="mt-1 text-sm text-ink-3">{selected.leads.length} contacts verified and ready</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-sm">
                      <thead>
                        <tr className="text-left text-ink-3">
                          <th className="px-5 py-3 font-medium">Contact</th>
                          <th className="px-3 py-3 font-medium">Company</th>
                          <th className="px-3 py-3 font-medium">Email</th>
                          <th className="px-5 py-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.leads.map((lead) => (
                          <tr key={lead.id} className="border-t border-line">
                            <td className="px-5 py-3">
                              <p className="font-semibold">{lead.fullName}</p>
                              <p className="text-xs text-ink-3">{lead.role}</p>
                            </td>
                            <td className="px-3 py-3 text-ink-2">{lead.companyName}</td>
                            <td className="px-3 py-3 text-ink-2">{lead.email}</td>
                            <td className="px-5 py-3">
                              <span className="inline-flex whitespace-nowrap rounded bg-ground px-2 py-0.5 text-xs font-semibold capitalize text-ink-2">
                                {lead.status.replace("_", " ")}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="rounded-md border border-line bg-surface p-5">
                  <h2 className="font-serif text-xl">Import leads via CSV</h2>
                  <p className="mt-1 text-sm text-ink-3">
                    Paste rows as <code className="text-ink">Name, Company, Role, Email</code>. Duplicates are skipped automatically.
                  </p>
                  <form onSubmit={handleImportCsv} className="mt-4 space-y-4">
                    <textarea
                      rows={6}
                      value={csvText}
                      onChange={(e) => setCsvText(e.target.value)}
                      className="w-full rounded-md border border-line-strong bg-surface p-3 font-mono text-xs leading-relaxed"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-cobalt px-4 text-sm font-semibold text-white hover:bg-cobalt-deep"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      Import into {selected.name}
                    </button>
                  </form>
                </section>
              </div>
            )}

            {tab === "copy" && selected && (
              <section aria-labelledby="copy-title" className="rounded-md border border-line bg-surface p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-xl">
                    <h2 id="copy-title" className="font-serif text-xl">
                      First email · {selected.name}
                    </h2>
                    <p className="mt-1 text-sm text-ink-3">
                      In My copy mode, 90% of leads get your message and 10% get AI copy as a control. If bounces reach 10%,
                      sending switches back to AI.
                    </p>
                  </div>
                  <div role="radiogroup" aria-label="Email source" className="inline-flex rounded-md border border-line-strong p-0.5 text-sm">
                    {[
                      { id: "instructions" as const, label: "AI written" },
                      { id: "my_copy" as const, label: "My copy, 90/10" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={copyMode === opt.id}
                        onClick={() => setCopyMode(opt.id)}
                        className={`cursor-pointer rounded px-3 py-1.5 font-medium transition-colors ${
                          copyMode === opt.id ? "bg-ink text-surface" : "text-ink-2 hover:text-ink"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  <div className="space-y-4">
                    <label className="block">
                      <span className="text-sm font-medium text-ink-2">Subject</span>
                      <input
                        value={customSubject}
                        onChange={(e) => setCustomSubject(e.target.value)}
                        className="mt-1.5 h-10 w-full rounded-md border border-line-strong bg-surface px-3 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-sm font-medium text-ink-2">Body</span>
                      <textarea
                        rows={8}
                        value={customBody}
                        onChange={(e) => setCustomBody(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-line-strong bg-surface px-3 py-2.5 text-sm leading-relaxed"
                      />
                    </label>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-ink-3">Variables: {"{{first_name}}"}, {"{{company_name}}"}</p>
                      <button
                        type="button"
                        onClick={handleSaveCopy}
                        disabled={savingCopy}
                        className="h-9 cursor-pointer rounded-md bg-cobalt px-4 text-sm font-semibold text-white hover:bg-cobalt-deep"
                      >
                        {savingCopy ? "Saving..." : "Save copy"}
                      </button>
                    </div>
                  </div>
                  <div className="rounded-md bg-ground p-5">
                    <p className="text-sm text-ink-3">Preview for Maya Lin at Studio Bloom</p>
                    <p className="mt-3 border-b border-line pb-3 font-semibold">
                      {customSubject.replaceAll("{{company_name}}", "Studio Bloom")}
                    </p>
                    <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">
                      {customBody.replaceAll("{{first_name}}", "Maya").replaceAll("{{company_name}}", "Studio Bloom")}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {tab === "replies" && (
              <section aria-labelledby="replies-title" className="rounded-md border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <h2 id="replies-title" className="font-serif text-xl">
                    Replies & Hot Leads
                  </h2>
                  <p className="text-sm text-ink-3">
                    Auto-reply {project.autoReplyEnabled ? "on, 15 minute delay" : "paused"}
                  </p>
                </div>
                <ul className="divide-y divide-line">
                  {replyThreads.map((lead) => (
                    <li key={lead.id} className="grid gap-4 px-5 py-5 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
                      <div>
                        <p className="font-semibold">{lead.fullName}</p>
                        <p className="text-sm text-ink-3">{lead.companyName}</p>
                        <span
                          className={`mt-2 inline-flex whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${
                            lead.status === "meeting_booked" ? "bg-sage-soft text-sage" : "bg-cobalt-soft text-cobalt"
                          }`}
                        >
                          {lead.status === "meeting_booked" ? "Demo booked" : "Hot lead"}
                        </span>
                      </div>
                      <div className="space-y-3">
                        {lead.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`rounded-md p-4 ${m.direction === "outbound" ? "bg-ground" : "border border-line bg-surface"}`}
                          >
                            <p className="text-xs font-medium text-ink-3">
                              {m.direction === "inbound" ? "Their reply" : `Reply sent (${m.copyVariant})`}
                            </p>
                            <p className="mt-1 text-[15px] leading-relaxed text-ink">{m.body}</p>
                          </div>
                        ))}
                        <div className="flex flex-wrap gap-2 pt-2">
                          <input
                            value={replyDrafts[lead.id] ?? ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [lead.id]: e.target.value }))
                            }
                            placeholder="Write a manual reply..."
                            className="h-9 min-w-[220px] flex-1 rounded-md border border-line-strong bg-surface px-3 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => handleSendReply(lead.id, false)}
                            className="h-9 cursor-pointer rounded-md bg-cobalt px-3.5 text-sm font-semibold text-white hover:bg-cobalt-deep"
                          >
                            Send reply
                          </button>
                          {lead.status !== "meeting_booked" && (
                            <button
                              type="button"
                              onClick={() => handleSendReply(lead.id, true)}
                              className="h-9 cursor-pointer rounded-md border border-sage px-3 text-sm font-semibold text-sage hover:bg-sage-soft"
                            >
                              Send &amp; book demo
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {tab === "mailboxes" && (
              <section aria-labelledby="mailboxes-title" className="rounded-md border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
                  <div>
                    <h2 id="mailboxes-title" className="font-serif text-xl">
                      Mailboxes
                    </h2>
                    <p className="mt-1 text-sm text-ink-3">
                      SPF, DKIM, and DMARC checked. Own mailboxes send first; the shared pool covers the rest.
                    </p>
                  </div>
                  <form onSubmit={handleAddMailbox} className="flex gap-2">
                    <input
                      type="email"
                      value={newMailboxEmail}
                      onChange={(e) => setNewMailboxEmail(e.target.value)}
                      placeholder="name@yourdomain.com"
                      className="h-9 w-56 rounded-md border border-line-strong bg-surface px-3 text-sm"
                      required
                    />
                    <button
                      type="submit"
                      className="h-9 cursor-pointer rounded-md bg-cobalt px-3.5 text-sm font-semibold text-white hover:bg-cobalt-deep"
                    >
                      Add mailbox
                    </button>
                  </form>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-sm tabular-nums">
                    <thead>
                      <tr className="text-left text-ink-3">
                        <th scope="col" className="px-5 py-3 font-medium">Address</th>
                        <th scope="col" className="px-3 py-3 font-medium">Pool</th>
                        <th scope="col" className="px-3 py-3 text-right font-medium">Inbox rate</th>
                        <th scope="col" className="px-3 py-3 text-right font-medium">Today</th>
                        <th scope="col" className="px-5 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {project.mailboxes.map((mb) => (
                        <tr key={mb.id} className="border-t border-line">
                          <td className="px-5 py-3.5 font-medium">{mb.address}</td>
                          <td className="px-3 py-3.5 text-ink-2">{mb.type}</td>
                          <td className="px-3 py-3.5 text-right">{mb.inboxRate.toFixed(1)}%</td>
                          <td className="px-3 py-3.5 text-right">
                            {mb.dailySent} / {mb.dailyCap}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${
                                mb.status === "Sending" ? "bg-sage-soft text-sage" : "bg-amber-soft text-amber"
                              }`}
                            >
                              {mb.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
