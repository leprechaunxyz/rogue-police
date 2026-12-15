import { afterEach, describe, expect, it, vi } from "vitest";
import { proxyWorker, resolveWorkerOrigin } from "./worker-proxy";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("resolveWorkerOrigin", () => {
  it("defaults Vercel Preview deployments to the isolated branch Preview API", () => {
    expect(resolveWorkerOrigin({ vercelEnv: "preview" })).toBe(
      "https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev",
    );
  });
  it("preserves an explicit API origin for a Preview branch", () => {
    expect(resolveWorkerOrigin({
      vercelEnv: "preview",
      apiUrl: "https://custom-staging.example.workers.dev///",
    })).toBe("https://custom-staging.example.workers.dev");
  });
  it("keeps production as the default outside Preview", () => {
    expect(resolveWorkerOrigin({ vercelEnv: "production" })).toBe(
      "https://rogue-police-api.leprechaunxyz.workers.dev",
    );
  });
});

describe("proxyWorker", () => {
  it("forwards a signed trusted Cloudflare ingress IP to the same-zone API Worker", async () => {
    vi.stubEnv("ROGUE_POLICE_PROXY_SECRET", "unit-test-proxy-secret");
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      void _input; void _init;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchSpy);
    const request = new Request("https://web.example.test/api/v2/history", {
      headers: {
        Cookie: "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
        "CF-Connecting-IP": "203.0.113.10",
      },
    });
    await proxyWorker(request, "/api/v2/history", { requiresSession: true });
    const init = fetchSpy.mock.calls[0]?.[1];
    const headers = new Headers(init?.headers);
    expect(headers.get("x-real-ip")).toBe("203.0.113.10");
    const timestamp = headers.get("x-rogue-proxy-timestamp");
    const signature = headers.get("x-rogue-proxy-signature");
    expect(timestamp).toMatch(/^\d+$/);
    expect(signature).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const key = await crypto.subtle.importKey(
      "raw", new TextEncoder().encode("unit-test-proxy-secret"),
      { name: "HMAC", hash: "SHA-256" }, false, ["verify"],
    );
    const binary = atob((signature ?? "").replace(/-/g, "+").replace(/_/g, "/") + "=");
    const signatureBytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const payload = [timestamp, "GET", "/api/v2/history", "203.0.113.10", ""].join("\n");
    await expect(
      crypto.subtle.verify("HMAC", key, signatureBytes, new TextEncoder().encode(payload)),
    ).resolves.toBe(true);
    expect(headers.get("Cookie")).toBe(
      "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
    );
  });
  it("preserves Retry-After on upstream rate-limit responses", async () => {
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      void _input; void _init;
      return new Response(JSON.stringify({ error: { code: "SESSION_RATE_LIMITED" } }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "37" },
      });
    });
    vi.stubGlobal("fetch", fetchSpy);
    const request = new Request("https://web.example.test/api/v2/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    const response = await proxyWorker(request, "/api/v2/session", { method: "POST" });
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("37");
    expect(await response.json()).toEqual({ error: { code: "SESSION_RATE_LIMITED" } });
  });
  it("does not invent a client IP when the ingress header is absent", async () => {
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      void _input; void _init;
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchSpy);
    const request = new Request("https://web.example.test/api/v2/health");
    await proxyWorker(request, "/api/v2/health");
    const init = fetchSpy.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).has("x-real-ip")).toBe(false);
  });
});
