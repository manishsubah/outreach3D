import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrSeedWorkspace } from "@/lib/workspace";
import { isAuthorizedRequest } from "@/lib/security";

const ReplySchema = z.object({
  leadId: z.string().min(1).max(64),
  body: z.string().trim().min(2).max(5000),
  markBooked: z.boolean().optional(),
});

export async function POST(request: Request) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const json = await request.json();
    const parsed = ReplySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Reply cannot be empty" }, { status: 422 });
    }

    const org = await getOrSeedWorkspace();
    const lead = await prisma.lead.findFirst({
      where: { id: parsed.data.leadId, campaign: { project: { organizationId: org.id } } },
    });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const message = await prisma.emailMessage.create({
      data: {
        leadId: lead.id,
        direction: "outbound",
        subject: `Re: ${lead.companyName}`,
        body: parsed.data.body,
        copyVariant: "manual",
      },
    });

    if (parsed.data.markBooked) {
      await prisma.lead.update({
        where: { id: lead.id },
        data: { status: "meeting_booked" },
      });
      await prisma.campaign.update({
        where: { id: lead.campaignId },
        data: { meetingsBooked: { increment: 1 } },
      });
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to send reply" }, { status: 500 });
  }
}
