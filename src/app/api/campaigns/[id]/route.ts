import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrSeedWorkspace } from "@/lib/workspace";
import { isAuthorizedRequest } from "@/lib/security";

const PatchCampaignSchema = z.object({
  status: z.enum(["discovery", "review", "outreach", "listening"]).optional(),
  copyMode: z.enum(["instructions", "my_copy"]).optional(),
  customSubject: z.string().max(200).optional(),
  customBody: z.string().max(5000).optional(),
  dailyLimitUsd: z.number().min(1).max(1000).optional(),
  action: z.enum(["send_batch"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = PatchCampaignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid campaign update" }, { status: 422 });
    }

    const org = await getOrSeedWorkspace();
    const ownedCampaign = await prisma.campaign.findFirst({
      where: { id, project: { organizationId: org.id } },
      include: {
        project: { include: { organization: true } },
        leads: { where: { status: "queued" }, take: 10 },
      },
    });
    if (!ownedCampaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    if (parsed.data.action === "send_batch") {
      const batchSize = Math.max(ownedCampaign.leads.length, 5);
      const cost = Number((batchSize * 0.04).toFixed(2));

      if (ownedCampaign.project.organization.creditBalance < cost) {
        return NextResponse.json(
          { error: "Insufficient credit balance to send this batch." },
          { status: 402 }
        );
      }

      const result = await prisma.$transaction(async (tx) => {
        const freshOrg = await tx.organization.findUniqueOrThrow({
          where: { id: ownedCampaign.project.organizationId },
        });
        if (freshOrg.creditBalance < cost) {
          throw new Error("INSUFFICIENT_CREDITS");
        }
        const newBalance = Number((freshOrg.creditBalance - cost).toFixed(2));

        if (ownedCampaign.leads.length > 0) {
          await tx.lead.updateMany({
            where: { id: { in: ownedCampaign.leads.map((l) => l.id) } },
            data: { status: "sent" },
          });
        }

        await tx.organization.update({
          where: { id: freshOrg.id },
          data: { creditBalance: newBalance },
        });

        const updated = await tx.campaign.update({
          where: { id: ownedCampaign.id },
          data: {
            status: "outreach",
            emailsSent: { increment: batchSize },
          },
          include: {
            leads: { include: { messages: true } },
          },
        });

        return { updated, newBalance };
      });

      return NextResponse.json({
        campaign: result.updated,
        creditBalance: result.newBalance,
        sentCount: batchSize,
        costUsd: cost,
      });
    }

    const { action: _unused, ...fields } = parsed.data;
    const updated = await prisma.campaign.update({
      where: { id: ownedCampaign.id },
      data: fields,
      include: {
        leads: { include: { messages: true } },
      },
    });

    return NextResponse.json({ campaign: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "INSUFFICIENT_CREDITS") {
      return NextResponse.json({ error: "Insufficient credit balance." }, { status: 402 });
    }
    return NextResponse.json({ error: "Failed to update campaign" }, { status: 500 });
  }
}
