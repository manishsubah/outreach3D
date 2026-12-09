import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrSeedWorkspace } from "@/lib/workspace";
import { isAuthorizedRequest, sanitizeCsvCell } from "@/lib/security";

const ImportLeadsSchema = z.object({
  csvText: z.string().min(5).max(100_000, "CSV payload exceeds 100 KB limit"),
});

const EmailSchema = z.string().email().max(254);
const MAX_ROWS_PER_IMPORT = 500;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id: campaignId } = await context.params;
    const body = await request.json();
    const parsed = ImportLeadsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please paste CSV rows to import" },
        { status: 422 }
      );
    }

    const org = await getOrSeedWorkspace();
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, project: { organizationId: org.id } },
    });
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    const lines = parsed.data.csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, MAX_ROWS_PER_IMPORT + 1);

    const existing = await prisma.lead.findMany({
      where: { campaignId: campaign.id },
      select: { email: true },
    });
    const existingSet = new Set(existing.map((e) => e.email.toLowerCase()));

    const toCreate: Array<{
      campaignId: string;
      fullName: string;
      role: string;
      companyName: string;
      companyDomain: string;
      email: string;
      fitScore: number;
      status: string;
    }> = [];

    for (const line of lines) {
      if (toCreate.length >= MAX_ROWS_PER_IMPORT) break;
      const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      if (cols.length < 2) continue;
      if (cols.some((c) => c.toLowerCase() === "email")) continue;

      const rawEmail = cols.find((c) => c.includes("@")) ?? "";
      const validEmail = EmailSchema.safeParse(rawEmail.toLowerCase());
      if (!validEmail.success || existingSet.has(validEmail.data)) continue;

      existingSet.add(validEmail.data);
      const domain = validEmail.data.split("@")[1] ?? "company.com";
      toCreate.push({
        campaignId: campaign.id,
        fullName: sanitizeCsvCell(cols[0] || validEmail.data.split("@")[0]),
        role: sanitizeCsvCell(cols[2] || "Decision Maker"),
        companyName: sanitizeCsvCell(cols[1] || domain.split(".")[0]),
        companyDomain: domain.slice(0, 120),
        email: validEmail.data,
        fitScore: 86,
        status: "queued",
      });
    }

    if (toCreate.length === 0) {
      return NextResponse.json(
        { error: "No new valid emails found. Use format: Name, Company, Role, email@domain.com" },
        { status: 422 }
      );
    }

    await prisma.lead.createMany({ data: toCreate });

    const leads = await prisma.lead.findMany({
      where: { campaignId: campaign.id },
      orderBy: { createdAt: "desc" },
      include: { messages: true },
    });

    return NextResponse.json({ importedCount: toCreate.length, leads }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to import leads" }, { status: 500 });
  }
}
