import { describe, expect, it } from "vitest";
import { resolveWorkerOrigin } from "./worker-proxy";

describe("resolveWorkerOrigin", () => {
  it("uses the production API only for a production deployment", () => {
    expect(resolveWorkerOrigin("production")).toBe(
      "https://rogue-police-api.leprechaunxyz.workers.dev",
    );
  });

  it("does not fall back to production for a Vercel Preview", () => {
    expect(resolveWorkerOrigin("preview")).toBe("http://127.0.0.1:8787");
  });

  it("uses the explicitly configured staging API in Preview", () => {
    expect(resolveWorkerOrigin(
      "preview",
      "https://rogue-police-api-staging.leprechaunxyz.workers.dev/",
    )).toBe("https://rogue-police-api-staging.leprechaunxyz.workers.dev");
  });

  it("uses local Worker development outside Vercel when no origin is configured", () => {
    expect(resolveWorkerOrigin(undefined)).toBe("http://127.0.0.1:8787");
  });

  it("ignores an empty configured origin and retains the safe environment fallback", () => {
    expect(resolveWorkerOrigin("preview", "  ")).toBe("http://127.0.0.1:8787");
  });
});
