import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getOrSeedWorkspace } from "@/lib/workspace";
import { isAuthorizedRequest } from "@/lib/security";

const CreateMailboxSchema = z.object({
  projectId: z.string().min(1).max(64),
  address: z.string().email("Please enter a valid email address").max(254),
  type: z.enum(["Own", "Shared"]).default("Own"),
  dailyCap: z.number().min(5).max(200).default(40),
});

export async function POST(request: Request) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const json = await request.json();
    const parsed = CreateMailboxSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid mailbox" },
        { status: 422 }
      );
    }

    const org = await getOrSeedWorkspace();
    const project = await prisma.project.findFirst({
      where: { id: parsed.data.projectId, organizationId: org.id },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const domain = parsed.data.address.split("@")[1] ?? "domain.com";
    const mailbox = await prisma.mailbox.create({
      data: {
        projectId: project.id,
        address: parsed.data.address.toLowerCase(),
        domain,
        type: parsed.data.type,
        status: "Warming",
        inboxRate: 97.5,
        dailySent: 0,
        dailyCap: parsed.data.dailyCap,
      },
    });

    return NextResponse.json({ mailbox }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Mailbox already exists or could not be added" }, { status: 409 });
  }
}
