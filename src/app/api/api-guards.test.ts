import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as analyzePOST } from "@/app/api/gtm/analyze/route";
import { PATCH as campaignPATCH } from "@/app/api/campaigns/[id]/route";

// These tests cover request guards that run before any database access,
// so they need no running database.

const SECRET = "test-secret-value-123";

describe("API guards when APP_API_SECRET is set", () => {
  beforeEach(() => {
    process.env.APP_API_SECRET = SECRET;
  });
  afterEach(() => {
    delete process.env.APP_API_SECRET;
  });

  it("rejects analyze requests without a token with 401", async () => {
    const res = await analyzePOST(
      new Request("http://localhost/api/gtm/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain: "stripe.com" }),
      })
    );
    expect(res.status).toBe(401);
  });

  it("rejects campaign updates without a token with 401", async () => {
    const res = await campaignPATCH(
      new Request("http://localhost/api/campaigns/abc", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "send_batch" }),
      }),
      { params: Promise.resolve({ id: "abc" }) }
    );
    expect(res.status).toBe(401);
  });
});

describe("analyze input validation", () => {
  it("rejects internal hosts with 422 before any network call", async () => {
    delete process.env.APP_API_SECRET;
    const res = await analyzePOST(
      new Request("http://localhost/api/gtm/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain: "169.254.169.254" }),
      })
    );
    expect(res.status).toBe(422);
  });
});
