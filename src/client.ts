export const API_BASE_URL = "https://optareach.com/api/v1";

type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class OptaReachClient {
  constructor(private readonly apiKey: string, private readonly fetcher: FetchLike = fetch) {}

  async get<T = unknown>(path: string): Promise<T> {
    // This is the sole HTTP boundary: only documented GET paths are issued by the CLI.
    const response = await this.fetcher(`${API_BASE_URL}${path}`, {
      method: "GET",
      headers: { "x-api-key": this.apiKey, accept: "application/json" },
    });
    const text = await response.text();
    let payload: unknown;
    try {
      payload = text ? JSON.parse(text) : undefined;
    } catch {
      throw new ApiError(`OptaReach returned invalid JSON (HTTP ${response.status})`, response.status);
    }
    if (!response.ok) {
      const body = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
      const error = body.error && typeof body.error === "object" ? body.error as Record<string, unknown> : {};
      const statusLabel = response.status === 401 ? "Authentication failed" :
        response.status === 403 ? "Permission denied" :
        response.status === 404 ? "Not found" :
        response.status === 422 ? "Request validation failed" :
        response.status === 429 ? "Rate limited by OptaReach" :
        response.status >= 500 ? "OptaReach upstream error" : "OptaReach request failed";
      const message = typeof error.message === "string" ? error.message : `${statusLabel} (HTTP ${response.status})`;
      throw new ApiError(message, response.status,
        typeof error.code === "string" ? error.code : undefined, error.details);
    }
    return payload as T;
  }
}
