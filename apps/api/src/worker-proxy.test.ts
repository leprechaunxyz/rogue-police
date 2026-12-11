import { afterEach, describe, expect, it, vi } from "vitest";
import { proxyWorker } from "../../web/src/lib/worker-proxy";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("proxyWorker", () => {
  it("forwards the trusted Cloudflare ingress IP as x-real-ip to the same-zone API Worker", async () => {
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchSpy);
    const request = new Request("https://web.example.test/api/v2/history", {
      headers: {
        Cookie: "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
        "CF-Connecting-IP": "203.0.113.10",
      },
    });

    await proxyWorker(request, "/api/v2/history", { requiresSession: true });

    const init = fetchSpy.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).get("x-real-ip")).toBe("203.0.113.10");
    expect(new Headers(init?.headers).get("Cookie")).toBe(
      "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
    );
  });

  it("preserves Retry-After on upstream rate-limit responses", async () => {
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ error: { code: "SESSION_RATE_LIMITED" } }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "37" },
      }),
    );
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

  it("preserves Retry-After from API rate-limit responses", async () => {
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ error: { code: "SESSION_RATE_LIMITED" } }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "60" },
      }),
    );
    vi.stubGlobal("fetch", fetchSpy);
    const request = new Request("https://web.example.test/api/v2/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });

    const response = await proxyWorker(request, "/api/v2/session", { method: "POST" });

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("60");
    expect(await response.json()).toMatchObject({ error: { code: "SESSION_RATE_LIMITED" } });
  });

  it("does not invent a client IP when the ingress header is absent", async () => {
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchSpy);
    const request = new Request("https://web.example.test/api/v2/health");

    await proxyWorker(request, "/api/v2/health");

    const init = fetchSpy.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).has("x-real-ip")).toBe(false);
  });
});
