const encoder = new TextEncoder();

function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]{43}$/.test(value)) return null;
  try {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/") + "=";
    const binary = atob(base64);
    if (binary.length !== 32) return null;
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Trust the web proxy's forwarded ingress IP only when its short-lived HMAC
 * signature verifies. Direct requests continue to use Cloudflare's edge header.
 */
export async function resolveTrustedClientIp(
  request: Request,
  sharedSecret?: string,
  nowMs = Date.now(),
): Promise<string | null> {
  const fallbackIp = request.headers.get("CF-Connecting-IP");
  if (!sharedSecret) return fallbackIp;

  const forwardedIp = request.headers.get("x-real-ip")?.trim();
  const timestamp = request.headers.get("x-rogue-proxy-timestamp");
  const signature = request.headers.get("x-rogue-proxy-signature");
  if (
    !forwardedIp ||
    forwardedIp.length > 64 ||
    !timestamp ||
    !signature
  ) return fallbackIp;

  const timestampSeconds = Number(timestamp);
  const nowSeconds = Math.floor(nowMs / 1000);
  if (
    !Number.isSafeInteger(timestampSeconds) ||
    Math.abs(nowSeconds - timestampSeconds) > 60
  ) return fallbackIp;

  const signatureBytes = decodeBase64Url(signature);
  if (!signatureBytes) return fallbackIp;

  try {
    const body = request.method === "GET" || request.method === "HEAD"
      ? ""
      : await request.clone().text();
    const url = new URL(request.url);
    const payload = [
      timestamp,
      request.method.toUpperCase(),
      url.pathname + url.search,
      forwardedIp,
      body,
    ].join("\n");
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(sharedSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      encoder.encode(payload),
    );
    return valid ? forwardedIp : fallbackIp;
  } catch {
    return fallbackIp;
  }
}
