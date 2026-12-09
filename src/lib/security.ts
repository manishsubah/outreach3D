import crypto from "crypto";
import dns from "dns/promises";
import net from "net";

const DOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const BLOCKED_TLDS = new Set(["local", "localhost", "internal", "lan", "home", "corp", "arpa"]);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true; // unspecified, RFC1918, loopback
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fe80:") || normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
  if (normalized.startsWith("::ffff:")) {
    return isPrivateIpv4(normalized.slice(7));
  }
  return false;
}

export function isPrivateIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) return isPrivateIpv6(ip);
  return true;
}

/**
 * Validates that a user-supplied domain is a syntactically valid public hostname
 * and does not resolve to loopback, RFC1918, link-local, or cloud metadata IPs.
 */
export async function validatePublicDomain(rawDomain: string): Promise<string | null> {
  const cleaned = rawDomain
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0]
    .toLowerCase();

  // Reject credentials, ports, IP literals, or invalid hostnames
  if (cleaned.includes("@") || cleaned.includes(":") || net.isIP(cleaned) !== 0) {
    return null;
  }
  if (cleaned.length > 253 || !DOMAIN_REGEX.test(cleaned)) {
    return null;
  }
  const tld = cleaned.split(".").pop() ?? "";
  if (BLOCKED_TLDS.has(tld)) {
    return null;
  }

  try {
    const records = await dns.lookup(cleaned, { all: true });
    if (records.length === 0) return null;
    for (const rec of records) {
      if (isPrivateIp(rec.address)) return null;
    }
    return cleaned;
  } catch {
    // DNS lookup failed — domain is still syntactically valid for offline/mock GTM drafting,
    // but caller must NOT fetch it over the network.
    return null;
  }
}

export function sanitizeDomainSyntax(rawDomain: string): string | null {
  const cleaned = rawDomain
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0]
    .toLowerCase();

  if (cleaned.includes("@") || cleaned.includes(":") || net.isIP(cleaned) !== 0) return null;
  if (cleaned.length > 253 || !DOMAIN_REGEX.test(cleaned)) return null;
  const tld = cleaned.split(".").pop() ?? "";
  if (BLOCKED_TLDS.has(tld)) return null;
  return cleaned;
}

/**
 * Prevents spreadsheet/CSV formula injection when lead data is later exported.
 */
export function sanitizeCsvCell(value: string): string {
  const trimmed = value.trim().slice(0, 160);
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

/**
 * Enforces Bearer token authentication whenever APP_API_SECRET is configured.
 * Uses constant-time comparison to avoid timing side-channels.
 */
export function isAuthorizedRequest(request: Request): boolean {
  const secret = process.env.APP_API_SECRET?.trim();
  if (!secret) return true;

  const header = request.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return false;
  const token = header.slice(7);

  const expectedBuf = Buffer.from(secret, "utf8");
  const actualBuf = Buffer.from(token, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
