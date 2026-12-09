import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrSeedWorkspace } from "@/lib/workspace";
import { isAuthorizedRequest } from "@/lib/security";

export async function GET(request: Request) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const org = await getOrSeedWorkspace();
    const project = org.projects[0];
    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
        creditBalance: org.creditBalance,
      },
      project,
      capabilities: {
        liveAiConfigured: Boolean(process.env.OPENAI_API_KEY),
        liveEmailConfigured: Boolean(process.env.RESEND_API_KEY),
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to load workspace" }, { status: 500 });
  }
}

const PatchProjectSchema = z.object({
  projectId: z.string().min(1).max(64),
  autopilotEnabled: z.boolean().optional(),
  autoReplyEnabled: z.boolean().optional(),
  dailyBudgetUsd: z.number().min(1).max(10000).optional(),
});

export async function PATCH(request: Request) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = PatchProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid project settings" }, { status: 422 });
    }

    const org = await getOrSeedWorkspace();
    const { projectId, ...data } = parsed.data;

    const existing = await prisma.project.findFirst({
      where: { id: projectId, organizationId: org.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const updated = await prisma.project.update({
      where: { id: existing.id },
      data,
    });
    return NextResponse.json({ project: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 });
  }
}
