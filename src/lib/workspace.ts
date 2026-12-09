import { prisma } from "@/lib/db";

export async function getOrSeedWorkspace() {
  let org = await prisma.organization.findFirst({
    include: {
      projects: {
        orderBy: { createdAt: "desc" },
        include: {
          campaigns: {
            orderBy: { createdAt: "asc" },
            include: {
              leads: {
                orderBy: { createdAt: "desc" },
                include: {
                  messages: {
                    orderBy: { sentAt: "asc" },
                  },
                },
              },
            },
          },
          mailboxes: {
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });

  if (!org) {
    org = await prisma.organization.create({
      data: {
        name: "Default Workspace",
        creditBalance: 30.0,
        projects: {
          create: {
            domain: "larksilk.com",
            businessSummary:
              "Larksilk supplies realistic silk florals by the box to event designers, wedding studios, and boutique hospitality groups.",
            dailyBudgetUsd: 25.0,
            autopilotEnabled: true,
            autoReplyEnabled: true,
            autoReplyDelayMins: 15,
            mailboxes: {
              create: [
                {
                  address: "m.lopez@outreach-node1.com",
                  domain: "outreach-node1.com",
                  type: "Own",
                  status: "Sending",
                  inboxRate: 98.4,
                  dailySent: 28,
                  dailyCap: 40,
                },
                {
                  address: "alex@outreach-node1.com",
                  domain: "outreach-node1.com",
                  type: "Own",
                  status: "Warming",
                  inboxRate: 97.1,
                  dailySent: 12,
                  dailyCap: 20,
                },
                {
                  address: "s.chen@shared-pool-eu.com",
                  domain: "shared-pool-eu.com",
                  type: "Shared",
                  status: "Sending",
                  inboxRate: 96.8,
                  dailySent: 35,
                  dailyCap: 45,
                },
              ],
            },
            campaigns: {
              create: [
                {
                  name: "Event designers & production studios",
                  status: "outreach",
                  fitScore: 92,
                  costPerLeadUsd: 1.69,
                  emailsSent: 312,
                  warmLeadsCount: 8,
                  meetingsBooked: 3,
                  dailyLimitUsd: 10,
                  offer: "Premium silk florals shipped by the box",
                  sampleEmail:
                    "Hi Maya, saw Studio Bloom designs full-scale event installs. Fresh florals wilt fast under venue lights. Our silk boxes carry across multiple events. Want a sample box?",
                  leads: {
                    create: [
                      {
                        fullName: "Maya Lin",
                        role: "Creative Director",
                        companyName: "Studio Bloom Events",
                        companyDomain: "studiobloom.co",
                        email: "maya@studiobloom.co",
                        fitScore: 95,
                        status: "meeting_booked",
                        messages: {
                          create: [
                            {
                              direction: "inbound",
                              subject: "Re: Studio Bloom x Quick question",
                              body: "Interesting. How do these hold up under warm venue lighting? Can you do Tuesday at 2pm?",
                              copyVariant: "ai",
                            },
                            {
                              direction: "outbound",
                              subject: "Re: Studio Bloom x Quick question",
                              body: "They are UV-treated and matte-finished for stage lights. Tuesday at 2pm works. Calendar invite sent.",
                              copyVariant: "ai",
                            },
                          ],
                        },
                      },
                      {
                        fullName: "Marcus Vance",
                        role: "Head of Production",
                        companyName: "Vance Live Design",
                        companyDomain: "vancelive.com",
                        email: "marcus@vancelive.com",
                        fitScore: 91,
                        status: "queued",
                      },
                      {
                        fullName: "Elena Rostova",
                        role: "Founder",
                        companyName: "Atelier Lumiere",
                        companyDomain: "atelierlumiere.io",
                        email: "elena@atelierlumiere.io",
                        fitScore: 89,
                        status: "queued",
                      },
                    ],
                  },
                },
                {
                  name: "Wedding floral studios",
                  status: "outreach",
                  fitScore: 88,
                  costPerLeadUsd: 1.87,
                  emailsSent: 215,
                  warmLeadsCount: 5,
                  meetingsBooked: 2,
                  dailyLimitUsd: 8,
                  offer: "Repeatable floral inventory with no waste",
                  sampleEmail:
                    "Hi Claire, loved your recent Napa wedding installation. Studios using our silk stems cut per-event flower waste. Open to comparing a sample box?",
                  leads: {
                    create: [
                      {
                        fullName: "Claire Bennett",
                        role: "Owner & Lead Florist",
                        companyName: "Napa Petals Co.",
                        companyDomain: "napapetals.com",
                        email: "claire@napapetals.com",
                        fitScore: 90,
                        status: "hot",
                        messages: {
                          create: [
                            {
                              direction: "inbound",
                              subject: "Re: Napa Petals Co. x Sample box",
                              body: "We would like to test a sample box before autumn wedding bookings. What is the minimum order?",
                              copyVariant: "my_copy",
                            },
                            {
                              direction: "outbound",
                              subject: "Re: Napa Petals Co. x Sample box",
                              body: "There is no minimum on sample boxes. I can ship a starter kit today. Should I send it to your Napa studio?",
                              copyVariant: "ai",
                            },
                          ],
                        },
                      },
                      {
                        fullName: "Hannah Park",
                        role: "Studio Manager",
                        companyName: "Willow & Sage",
                        companyDomain: "willowandsage.co",
                        email: "hannah@willowandsage.co",
                        fitScore: 86,
                        status: "queued",
                      },
                    ],
                  },
                },
                {
                  name: "Boutique hotels & hospitality groups",
                  status: "review",
                  fitScore: 79,
                  costPerLeadUsd: 2.15,
                  emailsSent: 0,
                  warmLeadsCount: 0,
                  meetingsBooked: 0,
                  dailyLimitUsd: 7,
                  offer: "Lobby arrangements that look the same all year",
                  sampleEmail:
                    "Hi Daniel, noticed The Mercer refreshes lobby florals weekly. Our silk arrangements keep the same look year-round for less.",
                  leads: {
                    create: [
                      {
                        fullName: "Daniel Brooks",
                        role: "Director of Operations",
                        companyName: "The Mercer Group",
                        companyDomain: "themercergroup.com",
                        email: "dbrooks@themercergroup.com",
                        fitScore: 82,
                        status: "queued",
                      },
                    ],
                  },
                },
              ],
            },
          },
        },
      },
      include: {
        projects: {
          orderBy: { createdAt: "desc" },
          include: {
            campaigns: {
              orderBy: { createdAt: "asc" },
              include: {
                leads: {
                  orderBy: { createdAt: "desc" },
                  include: {
                    messages: {
                      orderBy: { sentAt: "asc" },
                    },
                  },
                },
              },
            },
            mailboxes: {
              orderBy: { createdAt: "asc" },
            },
          },
        },
      },
    });
  }

  return org;
}
