import { describe, expect, it } from "vitest";
import { resolveTrustedClientIp } from "./trusted-client-ip";

const encoder = new TextEncoder();

async function signedHeaders(
  secret: string,
  request: Request,
  clientIp: string,
  timestampSeconds = Math.floor(Date.now() / 1000),
) {
  const timestamp = String(timestampSeconds);
  const body = request.method === "GET" || request.method === "HEAD" ? "" : await request.clone().text();
  const url = new URL(request.url);
  const payload = [
    timestamp,
    request.method.toUpperCase(),
    url.pathname + url.search,
    clientIp,
    body,
  ].join("\n");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
  let binary = "";
  for (const byte of signature) binary += String.fromCharCode(byte);
  const encoded = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return {
    "x-real-ip": clientIp,
    "x-rogue-proxy-timestamp": timestamp,
    "x-rogue-proxy-signature": encoded,
  };
}

describe("resolveTrustedClientIp", () => {
  it("uses the signed ingress IP forwarded by the web Worker", async () => {
    const secret = "unit-test-proxy-secret";
    const request = new Request("https://api.example.test/api/v2/investigations/token?mode=full", {
      method: "POST",
      headers: {
        "CF-Connecting-IP": "192.0.2.10",
        ...(await signedHeaders(secret, new Request("https://api.example.test/api/v2/investigations/token?mode=full", {
          method: "POST",
          body: "{}",
        }), "198.51.100.42")),
      },
      body: "{}",
    });

    await expect(resolveTrustedClientIp(request, secret)).resolves.toBe("198.51.100.42");
  });

  it("falls back to Cloudflare's edge IP when the signature is invalid", async () => {
    const request = new Request("https://api.example.test/api/v2/session", {
      headers: {
        "CF-Connecting-IP": "192.0.2.10",
        "x-real-ip": "198.51.100.42",
        "x-rogue-proxy-timestamp": String(Math.floor(Date.now() / 1000)),
        "x-rogue-proxy-signature": "A".repeat(43),
      },
    });

    await expect(resolveTrustedClientIp(request, "unit-test-proxy-secret")).resolves.toBe("192.0.2.10");
  });

  it("rejects expired proxy signatures", async () => {
    const secret = "unit-test-proxy-secret";
    const clientIp = "198.51.100.42";
    const requestForSignature = new Request("https://api.example.test/api/v2/session");
    const headers = await signedHeaders(secret, requestForSignature, clientIp, Math.floor(Date.now() / 1000) - 120);
    const request = new Request("https://api.example.test/api/v2/session", {
      headers: { "CF-Connecting-IP": "192.0.2.10", ...headers },
    });

    await expect(resolveTrustedClientIp(request, secret)).resolves.toBe("192.0.2.10");
  });

  it("uses the direct Cloudflare IP when no proxy secret is configured", async () => {
    const request = new Request("https://api.example.test/api/v2/session", {
      headers: {
        "CF-Connecting-IP": "192.0.2.10",
        "x-real-ip": "198.51.100.42",
      },
    });

    await expect(resolveTrustedClientIp(request)).resolves.toBe("192.0.2.10");
  });
});
