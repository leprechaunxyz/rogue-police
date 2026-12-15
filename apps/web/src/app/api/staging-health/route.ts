export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const response = await fetch(
      "https://rogue-police-api-staging.leprechaunxyz.workers.dev/api/v2/health",
      { cache: "no-store", signal: AbortSignal.timeout(10_000) },
    );
    const payload = await response.json();
    return Response.json(payload, {
      status: response.status,
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return Response.json(
      { ok: false, error: "Staging Worker did not respond." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
