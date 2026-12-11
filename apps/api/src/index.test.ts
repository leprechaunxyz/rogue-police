import { describe, expect, it } from "vitest";
import worker from "./index";

describe("Worker API shell", () => {
  it("exposes a versioned health endpoint without leaking secrets", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/health"),
      { COINGECKO_API_KEY: "must-not-be-returned" },
    );
    const body = await response.json() as Record<string, unknown>;
    expect(response.status).toBe(200);
    expect(body.apiVersion).toBe("v2");
    expect(body.coinGeckoConfigured).toBe(true);
    expect(JSON.stringify(body)).not.toContain("must-not-be-returned");
  });

  it("rejects unknown routes with a stable error envelope", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/unknown"),
      {},
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "NOT_FOUND", message: "API route not found." },
    });
  });

  it("does not grant CORS to arbitrary origins", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/health", {
        headers: { Origin: "https://malicious.example" },
      }),
      { APP_ORIGIN: "https://rogue-police.example" },
    );
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("allows the configured frontend origin", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/health", {
        headers: { Origin: "https://rogue-police.example" },
      }),
      { APP_ORIGIN: "https://rogue-police.example" },
    );
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://rogue-police.example",
    );
  });
});
