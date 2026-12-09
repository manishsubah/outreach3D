import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrSeedWorkspace } from "@/lib/workspace";
import { isAuthorizedRequest, sanitizeDomainSyntax, validatePublicDomain } from "@/lib/security";

const AnalyzeRequestSchema = z.object({
  domain: z.string().trim().min(3, "Please enter a valid domain").max(253),
});

const MAX_HTML_BYTES = 100_000;

async function fetchSiteSummary(domain: string): Promise<string | null> {
  const safeHost = await validatePublicDomain(domain);
  if (!safeHost) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://${safeHost}`, {
      signal: controller.signal,
      redirect: "manual", // Prevent SSRF via open redirects to internal/metadata IPs
      headers: { "User-Agent": "Outreach3D-GTM-Bot/1.0" },
    });
    clearTimeout(timer);

    if (!res.ok || res.status >= 300) return null;
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) return null;

    const reader = res.body?.getReader();
    if (!reader) return null;
    let html = "";
    let totalBytes = 0;
    const decoder = new TextDecoder();

    while (totalBytes < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      totalBytes += value.byteLength;
      html += decoder.decode(value, { stream: true });
    }
    reader.cancel().catch(() => {});

    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    const parts = [titleMatch?.[1]?.trim(), descMatch?.[1]?.trim()].filter(Boolean);
    return parts.length > 0 ? parts.join(" — ").slice(0, 280) : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid domain" },
        { status: 422 }
      );
    }

    const cleanDomain = sanitizeDomainSyntax(parsed.data.domain);
    if (!cleanDomain) {
      return NextResponse.json(
        { error: "Please enter a public domain name (IP addresses and internal hosts are not allowed)." },
        { status: 422 }
      );
    }

    const brand = cleanDomain.split(".")[0] || "your company";
    const capitalizedBrand = brand.charAt(0).toUpperCase() + brand.slice(1);

    const liveSnippet = await fetchSiteSummary(cleanDomain);
    const summary =
      liveSnippet ??
      `${capitalizedBrand} delivers B2B workflow automation and high-ROI solutions for growth-focused teams.`;

    const org = await getOrSeedWorkspace();

    const project = await prisma.project.create({
      data: {
        organizationId: org.id,
        domain: cleanDomain,
        businessSummary: summary,
        dailyBudgetUsd: 25.0,
        autopilotEnabled: true,
        autoReplyEnabled: true,
        mailboxes: {
          create: [
            {
              address: `outreach@${cleanDomain.replace(/\./g, "-")}-mail.com`,
              domain: `${cleanDomain.replace(/\./g, "-")}-mail.com`,
              type: "Own",
              status: "Warming",
              inboxRate: 97.6,
              dailySent: 0,
              dailyCap: 40,
            },
            {
              address: `s.chen@shared-pool-${Date.now().toString().slice(-4)}.com`,
              domain: "shared-pool.com",
              type: "Shared",
              status: "Sending",
              inboxRate: 97.2,
              dailySent: 0,
              dailyCap: 45,
            },
          ],
        },
        campaigns: {
          create: [
            {
              name: "VP Sales & RevOps Leaders (Series A–C)",
              status: "review",
              fitScore: 94,
              costPerLeadUsd: 1.72,
              dailyLimitUsd: 12,
              offer: `Cut outbound ramp time by 70% with ${capitalizedBrand}`,
              sampleEmail: `Hi Sarah — noticed your RevOps team at AcmeCloud is scaling outbound. ${capitalizedBrand} helps teams book qualified pipeline without adding SDR headcount. Open to a 10-min look Tuesday?`,
              leads: {
                create: [
                  {
                    fullName: "Sarah Jenkins",
                    role: "VP of Revenue Operations",
                    companyName: "AcmeCloud",
                    companyDomain: "acmecloud.io",
                    email: "sarah@acmecloud.io",
                    fitScore: 94,
                    status: "queued",
                  },
                  {
                    fullName: "David Kim",
                    role: "Head of Sales",
                    companyName: "Northstar SaaS",
                    companyDomain: "northstarsaas.com",
                    email: "dkim@northstarsaas.com",
                    fitScore: 91,
                    status: "queued",
                  },
                ],
              },
            },
            {
              name: "B2B SaaS Founders & Heads of Growth",
              status: "discovery",
              fitScore: 89,
              costPerLeadUsd: 1.95,
              dailyLimitUsd: 8,
              offer: `Automated pipeline generation tailored for ${capitalizedBrand} buyers`,
              sampleEmail: `Hey Alex — saw your recent product launch. We built ${capitalizedBrand} to help lean growth teams turn target accounts into booked demos automatically. Worth sending a quick breakdown?`,
              leads: {
                create: [
                  {
                    fullName: "Alex Rivera",
                    role: "Co-founder & CEO",
                    companyName: "MetricFlow",
                    companyDomain: "metricflow.ai",
                    email: "alex@metricflow.ai",
                    fitScore: 89,
                    status: "queued",
                  },
                ],
              },
            },
            {
              name: "B2B Lead-Gen & Growth Agencies",
              status: "discovery",
              fitScore: 83,
              costPerLeadUsd: 2.3,
              dailyLimitUsd: 5,
              offer: `Multi-client automation powered by ${capitalizedBrand}`,
              sampleEmail: `Hi Jordan — agencies running multi-client outbound use ${capitalizedBrand} to manage projects, deliverability, and replies from one workspace. Want to see how it compares?`,
            },
          ],
        },
      },
      include: {
        campaigns: {
          orderBy: { createdAt: "asc" },
          include: {
            leads: {
              include: { messages: true },
            },
          },
        },
        mailboxes: true,
      },
    });

    return NextResponse.json({ project });
  } catch {
    return NextResponse.json({ error: "Failed to analyze domain" }, { status: 500 });
  }
}
