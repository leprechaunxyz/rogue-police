export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== "GET" || url.pathname !== "/api/v2/health") {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Route not found." } },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    let tables = [];
    let databaseOk = false;
    if (env.DB) {
      try {
        const result = await env.DB
          .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
          .all();
        tables = (result.results ?? []).map((row) => row.name);
        databaseOk = tables.includes("entities") &&
          tables.includes("investigations") &&
          tables.includes("observations") &&
          tables.includes("evidence") &&
          tables.includes("evidence_links") &&
          tables.includes("findings") &&
          tables.includes("investigation_snapshots") &&
          tables.includes("methodology_versions") &&
          tables.includes("audit_events");
      } catch {
        databaseOk = false;
      }
    }

    return Response.json(
      {
        ok: databaseOk,
        service: "rogue-police-api-staging",
        apiVersion: "v2",
        databaseConfigured: Boolean(env.DB),
        databaseReachable: Boolean(env.DB),
        forensicSchemaReady: databaseOk,
        schemaTableCount: tables.length,
        externalDataProvider: "CoinGecko",
        coinGeckoConfigured: false,
        mode: "staging-no-provider-secret",
      },
      { status: databaseOk ? 200 : 503, headers: { "Cache-Control": "no-store" } },
    );
  },
};
