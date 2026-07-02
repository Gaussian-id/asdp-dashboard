// Server-only HTTP client for the Spring Boot backend. Builds the AIF- header
// contract (see 01-backend-springboot/src/main/java/com/asdp/dashboard/filter/AifAuthFilter.java)
// and unwraps the { status, data, error } envelope every endpoint returns.

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: string[];
}

interface ApiEnvelope<T> {
  status: "success" | "error";
  data: T | null;
  error: ApiErrorBody | null;
}

export class SpringBootApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly httpStatus: number,
    public readonly details: string[] = []
  ) {
    super(message);
    this.name = "SpringBootApiError";
  }
}

function baseUrl(): string {
  const url = process.env.SPRING_BOOT_BASE_URL;
  if (!url) {
    throw new Error("SPRING_BOOT_BASE_URL is not set (required when DB_PROVIDER=springboot)");
  }
  return url.replace(/\/+$/, "");
}

function buildAifHeaders(idempotencyKey?: string): Record<string, string> {
  const clientId = process.env.SPRING_BOOT_CLIENT_ID;
  const token = process.env.SPRING_BOOT_CLIENT_TOKEN;
  if (!clientId || !token) {
    throw new Error("SPRING_BOOT_CLIENT_ID / SPRING_BOOT_CLIENT_TOKEN are not set");
  }

  const headers: Record<string, string> = {
    "AIF-Client-ID": clientId,
    "AIF-Authentication": `Bearer ${token}`,
    "AIF-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
    "Content-Type": "application/json",
  };
  if (idempotencyKey) {
    headers["AIF-Idempotency-Key"] = idempotencyKey;
  }
  return headers;
}

function buildUrl(path: string, searchParams?: Record<string, string | number | null | undefined>): string {
  const url = new URL(baseUrl() + path);
  for (const [key, value] of Object.entries(searchParams ?? {})) {
    if (value !== null && value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

interface SpringBootRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH";
  searchParams?: Record<string, string | number | null | undefined>;
  body?: unknown;
  idempotencyKey?: string;
}

export interface SpringBootResult<T> {
  data: T;
  /** True when the IdempotencyInterceptor short-circuited and replayed a cached response. */
  replayed: boolean;
}

async function springBootRequestRaw<T>(
  path: string,
  options: SpringBootRequestOptions = {}
): Promise<SpringBootResult<T>> {
  const url = buildUrl(path, options.searchParams);

  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers: buildAifHeaders(options.idempotencyKey),
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  let envelope: ApiEnvelope<T>;
  try {
    envelope = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new SpringBootApiError(
      "INVALID_RESPONSE",
      `Spring Boot returned a non-JSON response (HTTP ${response.status}) for ${path}`,
      response.status
    );
  }

  if (!response.ok || envelope.status === "error") {
    const error = envelope.error ?? {
      code: "UNKNOWN_ERROR",
      message: `Request to ${path} failed with HTTP ${response.status}`,
    };
    throw new SpringBootApiError(error.code, error.message, response.status, error.details ?? []);
  }

  return {
    data: envelope.data as T,
    replayed: response.headers.get("AIF-Idempotency-Replayed") === "true",
  };
}

/**
 * Calls one /v1/dashboard/* endpoint and returns the unwrapped `data` payload.
 * Throws SpringBootApiError on any `status: "error"` envelope or non-2xx response.
 */
export async function springBootRequest<T>(path: string, options: SpringBootRequestOptions = {}): Promise<T> {
  const { data } = await springBootRequestRaw<T>(path, options);
  return data;
}

/** Same as springBootRequest, but also surfaces whether the response was an idempotent replay. */
export async function springBootRequestWithReplay<T>(
  path: string,
  options: SpringBootRequestOptions = {}
): Promise<SpringBootResult<T>> {
  return springBootRequestRaw<T>(path, options);
}
