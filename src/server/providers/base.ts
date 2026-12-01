import type {
  ProviderAdapter,
  ProviderConfig,
  ProviderHealth,
  ProviderName,
  ProviderType,
  FlightSearchParams,
  FlightOffer,
  FareCalendarParams,
  FareCalendarDay,
  RouteGraphParams,
  RouteGraphData,
  AirportSuggestion,
} from "./types";

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

export abstract class BaseProviderAdapter implements ProviderAdapter {
  abstract readonly name: ProviderName;
  abstract readonly supportedTypes: ProviderType[];

  protected config: ProviderConfig;
  public initialized = false;
  protected requestCount = 0;
  protected lastRequestTime = 0;

  constructor(config: Partial<ProviderConfig> & { baseUrl: string }) {
    this.config = {
      name: (config.name || "skyscanner") as ProviderName,
      displayName: config.displayName || "Provider",
      accessMethod: config.accessMethod || "api",
      enabled: config.enabled ?? true,
      supportedTypes: config.supportedTypes || [],
      supportedCabins: config.supportedCabins || ["economy"],
      supportedTripTypes: config.supportedTripTypes || ["one_way"],
      supportedCurrencies: config.supportedCurrencies || ["INR", "USD"],
      ...config,
      baseUrl: config.baseUrl,
    } as ProviderConfig;
  }

  async initialize(): Promise<void> {
    this.initialized = true;
  }

  abstract healthCheck(): Promise<ProviderHealth>;

  protected async makeRequest<T = any>(
    url: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const timeoutMs = options.timeoutMs ?? 30000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      Accept: "application/json",
      "User-Agent": "AIRDEX/1.0 (+https://airdex.app)",
      ...this.config.headers,
      ...(options.headers as Record<string, string>),
    };

    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    try {
      await this.enforceRateLimit();

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        throw new Error(
          `HTTP ${response.status}: ${response.statusText} - ${errorText.slice(0, 300)}`
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error && error.name === "AbortError") {
        throw new Error(`Request timeout after ${timeoutMs}ms`);
      }
      throw error;
    }
  }

  protected async enforceRateLimit(): Promise<void> {
    if (process.env.NODE_ENV === "test") {
      this.lastRequestTime = Date.now();
      this.requestCount++;
      return;
    }

    // Use a much shorter interval to avoid blocking requests while still
    // being polite to upstream APIs. Previous 2s default was the main bottleneck.
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    const minInterval = 60000 / (this.config.rateLimit?.requestsPerMinute || 120);

    if (timeSinceLastRequest < minInterval) {
      const waitTime = minInterval - timeSinceLastRequest;
      await new Promise((resolve) => setTimeout(resolve, waitTime));
    }

    this.lastRequestTime = Date.now();
    this.requestCount++;
  }

  searchAirports?(query: string, limit?: number): Promise<AirportSuggestion[]>;
  searchFlights?(params: FlightSearchParams): Promise<FlightOffer[]>;
  getFareCalendar?(params: FareCalendarParams): Promise<FareCalendarDay[]>;
  getRouteGraph?(params: RouteGraphParams): Promise<RouteGraphData>;

  async close(): Promise<void> {
    this.initialized = false;
  }

  protected buildUrl(path: string, params?: Record<string, string | number | boolean | undefined | null>): string {
    const url = new URL(path, this.config.baseUrl);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  getDefaultHeaders(): Record<string, string> {
    return {
      Accept: "application/json",
      "User-Agent": "AIRDEX/1.0 (+https://airdex.app)",
      ...this.config.headers,
    };
  }
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  retryableErrors?: string[];
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    baseDelayMs = 500,
    maxDelayMs = 5000,
    retryableErrors = ["ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "timeout", "503", "429"],
  } = options;

  let attempt = 0;

  while (true) {
    try {
      return await fn();
    } catch (error) {
      attempt++;

      if (attempt > maxRetries) {
        throw error;
      }

      const errorMessage = error instanceof Error ? error.message : String(error);
      const isRetryable = retryableErrors.some((e) => errorMessage.toLowerCase().includes(e.toLowerCase()));

      if (!isRetryable) {
        throw error;
      }

      const jitter = Math.random() * 200;
      const delay = Math.min(baseDelayMs * Math.pow(2, attempt - 1) + jitter, maxDelayMs);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
