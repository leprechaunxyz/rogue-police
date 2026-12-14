import { describe, expect, it, vi } from "vitest";
import { fetchProviderJson, ProviderHttpError } from "./provider-http";

describe("bounded provider HTTP client", () => {
  it("sends the API key only in the server-side request header and parses JSON", async () => {
    const fetchImpl = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      expect(new Headers(init?.headers).get("x-api-key")).toBe("test-secret");
      expect(init?.method).toBe("GET");
      return new Response(JSON.stringify({ records: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    const result = await fetchProviderJson<{ records: unknown[] }>({
      url: "https://provider.example.test/v1/records",
      apiKey: "test-secret",
      fetchImpl,
    });
    expect(result).toEqual({ records: [] });
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("maps authentication failures without exposing the provider response body", async () => {
    const fetchImpl = vi.fn(async () => new Response("secret diagnostic body", { status: 401 }));
    await expect(fetchProviderJson({
      url: "https://provider.example.test/v1/records",
      apiKey: "test-secret",
      fetchImpl,
    })).rejects.toMatchObject({
      code: "provider_http_error",
      status: 401,
      message: "Evidence provider authentication was rejected.",
    });
  });

  it("preserves a bounded Retry-After value on rate limits", async () => {
    const fetchImpl = vi.fn(async () => new Response("slow down", {
      status: 429,
      headers: { "retry-after": "120" },
    }));
    await expect(fetchProviderJson({
      url: "https://provider.example.test/v1/records",
      apiKey: "test-secret",
      fetchImpl,
    })).rejects.toMatchObject({
      code: "provider_rate_limited",
      status: 429,
      retryAfterSeconds: 120,
    });
  });

  it("rejects oversized declared and actual response bodies", async () => {
    const declared = vi.fn(async () => new Response("{}", {
      status: 200,
      headers: { "content-length": "5000" },
    }));
    await expect(fetchProviderJson({
      url: "https://provider.example.test/v1/records",
      apiKey: "test-secret",
      maxResponseBytes: 1024,
      fetchImpl: declared,
    })).rejects.toMatchObject({ code: "provider_response_too_large" });

    const actual = vi.fn(async () => new Response("x".repeat(2048), { status: 200 }));
    await expect(fetchProviderJson({
      url: "https://provider.example.test/v1/records",
      apiKey: "test-secret",
      maxResponseBytes: 1024,
      fetchImpl: actual,
    })).rejects.toMatchObject({ code: "provider_response_too_large" });
  });

  it("rejects malformed JSON with a safe error", async () => {
    const fetchImpl = vi.fn(async () => new Response("<html>oops</html>", { status: 200 }));
    await expect(fetchProviderJson({
      url: "https://provider.example.test/v1/records",
      apiKey: "test-secret",
      fetchImpl,
    })).rejects.toMatchObject({ code: "provider_invalid_json" });
  });

  it("maps network errors without leaking exception details", async () => {
    const fetchImpl = vi.fn(async () => { throw new Error("request included test-secret"); });
    await expect(fetchProviderJson({
      url: "https://provider.example.test/v1/records",
      apiKey: "test-secret",
      fetchImpl,
    })).rejects.toMatchObject({
      code: "provider_http_error",
      message: "Evidence provider could not be reached.",
    });
  });
});

describe("provider error type", () => {
  it("exposes typed safe metadata only", () => {
    const error = new ProviderHttpError("provider_timeout", "Timed out");
    expect(error.name).toBe("ProviderHttpError");
    expect(error.status).toBeNull();
  });
});
