import { afterEach, describe, expect, it } from "vitest";
import {
  isAuthorizedRequest,
  isPrivateIp,
  sanitizeCsvCell,
  sanitizeDomainSyntax,
} from "@/lib/security";

describe("isPrivateIp", () => {
  it.each([
    ["127.0.0.1", true],
    ["10.1.2.3", true],
    ["172.16.0.1", true],
    ["172.31.255.255", true],
    ["192.168.1.1", true],
    ["169.254.169.254", true],
    ["100.64.0.1", true],
    ["0.0.0.0", true],
    ["::1", true],
    ["fe80::1", true],
    ["fd00::1", true],
    ["::ffff:10.0.0.5", true],
    ["8.8.8.8", false],
    ["172.32.0.1", false],
    ["93.184.216.34", false],
  ])("classifies %s as private=%s", (ip, expected) => {
    expect(isPrivateIp(ip)).toBe(expected);
  });

  it("treats unparseable input as private (fail closed)", () => {
    expect(isPrivateIp("not-an-ip")).toBe(true);
  });
});

describe("sanitizeDomainSyntax", () => {
  it("normalizes URLs down to a bare hostname", () => {
    expect(sanitizeDomainSyntax("https://WWW.Example.com/path?q=1")).toBe("example.com");
  });

  it.each([
    "localhost",
    "intranet.local",
    "metadata.internal",
    "169.254.169.254",
    "user@example.com",
    "example.com:8080",
    "a",
    "bad_domain.com",
  ])("rejects %s", (input) => {
    expect(sanitizeDomainSyntax(input)).toBeNull();
  });

  it("accepts a normal public domain", () => {
    expect(sanitizeDomainSyntax("stripe.com")).toBe("stripe.com");
  });
});

describe("sanitizeCsvCell", () => {
  it.each(["=HYPERLINK(\"x\")", "+1", "-2", "@SUM(A1)"])(
    "neutralizes formula-like value %j",
    (value) => {
      expect(sanitizeCsvCell(value).startsWith("'")).toBe(true);
    }
  );

  it("never stores a value that starts with a formula character", () => {
    // Leading whitespace (including tabs) is trimmed before the check,
    // so the stored value can never begin with a tab or carriage return.
    for (const value of ["\tcmd", "\r=1+1", "  =SUM(A1)"]) {
      expect(/^[=+\-@\t\r]/.test(sanitizeCsvCell(value))).toBe(false);
    }
  });

  it("leaves ordinary values alone", () => {
    expect(sanitizeCsvCell("  Maya Lin  ")).toBe("Maya Lin");
  });

  it("truncates overly long values", () => {
    expect(sanitizeCsvCell("a".repeat(500)).length).toBe(160);
  });
});

describe("isAuthorizedRequest", () => {
  const original = process.env.APP_API_SECRET;

  afterEach(() => {
    if (original === undefined) delete process.env.APP_API_SECRET;
    else process.env.APP_API_SECRET = original;
  });

  const req = (auth?: string) =>
    new Request("http://localhost/api/x", {
      headers: auth ? { authorization: auth } : {},
    });

  it("allows everything when no secret is configured (local demo mode)", () => {
    delete process.env.APP_API_SECRET;
    expect(isAuthorizedRequest(req())).toBe(true);
  });

  it("requires the exact bearer token when a secret is set", () => {
    process.env.APP_API_SECRET = "s3cret-value";
    expect(isAuthorizedRequest(req("Bearer s3cret-value"))).toBe(true);
    expect(isAuthorizedRequest(req("Bearer wrong-value!"))).toBe(false);
    expect(isAuthorizedRequest(req("Bearer short"))).toBe(false);
    expect(isAuthorizedRequest(req())).toBe(false);
    expect(isAuthorizedRequest(req("Basic s3cret-value"))).toBe(false);
  });
});
