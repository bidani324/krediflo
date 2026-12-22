/**
 * @fileoverview SSRF-safe outbound fetching and download header helpers.
 */

import net from "node:net";
import dns from "node:dns/promises";
import type { Response } from "express";

const DEFAULT_MAX_BYTES = 15 * 1024 * 1024; // 15 MiB
const DEFAULT_TIMEOUT_MS = 30_000;

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) || // link-local / cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    a >= 224 // multicast / reserved
  );
}

function isPrivateIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === "::" || lower === "::1") return true;
  if (lower.startsWith("fe80:") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb")) return true;
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // ULA
  if (lower.startsWith("64:ff9b:")) return true; // NAT64 well-known prefix
  // IPv4-mapped IPv6 dotted form (e.g. ::ffff:127.0.0.1)
  const mappedDotted = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mappedDotted) return isPrivateIpv4(mappedDotted[1]);
  // IPv4-mapped IPv6 hex form produced by WHATWG URL parser (e.g. ::ffff:7f00:1)
  const mappedHex = lower.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1], 16);
    const lo = parseInt(mappedHex[2], 16);
    const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
    return isPrivateIpv4(ipv4);
  }
  return false;
}

export function isPrivateIp(address: string): boolean {
  const ipVersion = net.isIP(address);
  if (ipVersion === 4) return isPrivateIpv4(address);
  if (ipVersion === 6) return isPrivateIpv6(address);
  return true;
}

/**
 * Validates that a URL is an HTTPS URL pointing to a public host.
 * Rejects non-HTTPS schemes, credentials in URLs, localhost/internal suffixes,
 * and private/loopback/link-local IP literals.
 */
export function isSafeHttpsUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return false;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    return false;
  }

  if (net.isIP(host)) {
    return !isPrivateIp(host);
  }
  return true;
}

/**
 * Resolves DNS and verifies all returned records are public before fetching.
 * Protects against DNS rebinding / internal hostnames returning private IPs.
 */
export async function assertPublicHost(hostname: string): Promise<void> {
  const clean = hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(clean)) {
    if (isPrivateIp(clean)) throw new Error("Blocked private IP target");
    return;
  }
  const records = await dns.lookup(clean, { all: true, verbatim: true });
  if (records.length === 0) throw new Error("Could not resolve host");
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error("Blocked private IP resolution");
    }
  }
}

/**
 * Fetches binary content from a vendor-supplied HTTPS URL with SSRF protection,
 * redirect validation, timeout, and hard byte cap to prevent OOM DoS.
 */
export async function fetchSafeBinary(
  rawUrl: string,
  maxBytes: number = DEFAULT_MAX_BYTES,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<Buffer | null> {
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= 3; hop++) {
    if (!isSafeHttpsUrl(currentUrl)) return null;
    const parsed = new URL(currentUrl);
    try {
      await assertPublicHost(parsed.hostname);
    } catch {
      return null;
    }

    const resp = await fetch(currentUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get("location");
      if (!location) return null;
      try {
        currentUrl = new URL(location, currentUrl).toString();
      } catch {
        return null;
      }
      continue;
    }

    if (!resp.ok) return null;

    const declaredLength = Number(resp.headers.get("content-length") ?? 0);
    if (declaredLength > maxBytes) return null;

    if (!resp.body) {
      const buf = Buffer.from(await resp.arrayBuffer());
      return buf.length <= maxBytes ? buf : null;
    }

    const reader = resp.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, total);
  }

  return null;
}

/**
 * Strips path separators, control characters, and quotes from download filenames
 * so Content-Disposition headers cannot be injected or malformed.
 */
export function sanitizeDownloadFilename(rawName: string, fallback: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[\r\n\0"']/g, "")
    .replace(/[^\w.\- ()]/g, "_")
    .trim();
  return cleaned || fallback;
}

/**
 * Applies hardened headers for binary/document downloads.
 */
export function setDownloadHeaders(
  res: Response,
  contentType: string,
  fileName: string,
  extra?: { sandboxHtml?: boolean; contentLength?: number },
): void {
  const safeName = sanitizeDownloadFilename(fileName, "download");
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(safeName)}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (extra?.contentLength !== undefined) {
    res.setHeader("Content-Length", extra.contentLength);
  }
  if (extra?.sandboxHtml) {
    res.setHeader("Content-Security-Policy", "sandbox; default-src 'none'");
  }
}
