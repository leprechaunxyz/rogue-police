const UPSTREAM = "https://3ae34e29-rogue-police-api-staging.leprechaunxyz.workers.dev";
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const target = new URL(incoming.pathname + incoming.search, UPSTREAM);
    const headers = new Headers(request.headers);
    for (const name of ["host", "cf-connecting-ip", "cf-ray", "cf-worker", "cf-visitor"]) {
      headers.delete(name);
    }
    const init = {
      method: request.method,
      headers,
      redirect: "manual",
      signal: request.signal,
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
    }
    const upstream = await fetch(target, init);
    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.set("cache-control", "no-store");
    responseHeaders.set("x-robots-tag", "noindex");
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  },
};