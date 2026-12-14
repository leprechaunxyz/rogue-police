export type ProviderHttpFailureCode =
  | "provider_timeout"
  | "provider_http_error"
  | "provider_rate_limited"
  | "provider_invalid_json"
  | "provider_response_too_large";

export class ProviderHttpError extends Error {
  constructor(
    readonly code: ProviderHttpFailureCode,
    message: string,
    readonly status: number | null = null,
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = "ProviderHttpError";
  }
}

export interface ProviderJsonOptions {
  url: string;
  apiKey: string;
  timeoutMs?: number;
  maxResponseBytes?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Bounded server-side JSON request helper for third-party evidence providers.
 * It never logs or returns credentials or raw provider error bodies.
 */
export async function fetchProviderJson<T = unknown>(
  options: ProviderJsonOptions,
): Promise<T> {
  const timeoutMs = Math.min(10_000, Math.max(500, options.timeoutMs ?? 4_000));
  const maxResponseBytes = Math.min(1_000_000, Math.max(1_024, options.maxResponseBytes ?? 256_000));
  const fetchImpl = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(options.url, {
      method: "GET",
      headers: {
        accept: "application/json",
        "x-api-key": options.apiKey,
      },
      signal: controller.signal,
    });

    if (response.status === 429) {
      const retryHeader = response.headers.get("retry-after");
      const retryAfterSeconds = retryHeader && /^\\d+$/.test(retryHeader)
        ? Math.min(86_400, Number(retryHeader))
        : null;
      throw new ProviderHttpError(
        "provider_rate_limited",
        "The evidence provider rate limit was reached.",
        429,
        retryAfterSeconds,
      );
    }

    if (!response.ok) {
      throw new ProviderHttpError(
        "provider_http_error",
        response.status === 401 || response.status === 403
          ? "Evidence provider authentication was rejected."
          : "Evidence provider request failed.",
        response.status,
      );
    }

    const declaredLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > maxResponseBytes) {
      throw new ProviderHttpError(
        "provider_response_too_large",
        "Evidence provider response exceeded the configured size limit.",
        response.status,
      );
    }

    const body = await response.text();
    if (new TextEncoder().encode(body).byteLength > maxResponseBytes) {
      throw new ProviderHttpError(
        "provider_response_too_large",
        "Evidence provider response exceeded the configured size limit.",
        response.status,
      );
    }

    try {
      return JSON.parse(body) as T;
    } catch {
      throw new ProviderHttpError(
        "provider_invalid_json",
        "Evidence provider returned an invalid JSON response.",
        response.status,
      );
    }
  } catch (error) {
    if (error instanceof ProviderHttpError) throw error;
    if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) {
      throw new ProviderHttpError(
        "provider_timeout",
        "Evidence provider request timed out.",
      );
    }
    throw new ProviderHttpError(
      "provider_http_error",
      "Evidence provider could not be reached.",
    );
  } finally {
    clearTimeout(timeout);
  }
}
