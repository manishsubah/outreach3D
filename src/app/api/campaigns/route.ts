import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrSeedWorkspace } from "@/lib/workspace";
import { isAuthorizedRequest } from "@/lib/security";

const CreateCampaignSchema = z.object({
  projectId: z.string().min(1).max(64),
  name: z.string().trim().min(2).max(120),
  offer: z.string().trim().max(240).optional(),
  dailyLimitUsd: z.number().min(1).max(1000).default(10),
});

export async function POST(request: Request) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = CreateCampaignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid campaign name" }, { status: 422 });
    }

    const org = await getOrSeedWorkspace();
    const project = await prisma.project.findFirst({
      where: { id: parsed.data.projectId, organizationId: org.id },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const campaign = await prisma.campaign.create({
      data: {
        projectId: project.id,
        name: parsed.data.name,
        offer: parsed.data.offer || "Tailored B2B outreach offer",
        dailyLimitUsd: parsed.data.dailyLimitUsd,
        status: "discovery",
        fitScore: 85,
        sampleEmail: `Hi {{first_name}}, we noticed {{company_name}} fits our ${parsed.data.name} segment. ${parsed.data.offer || "Would love to share a quick idea."} Open to a brief chat?`,
      },
      include: {
        leads: { include: { messages: true } },
      },
    });

    return NextResponse.json({ campaign }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create campaign" }, { status: 500 });
  }
}
