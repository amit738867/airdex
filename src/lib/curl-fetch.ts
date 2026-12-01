import https from "https";
import http from "http";

export interface CurlFetchOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  headers?: Record<string, string>;
  body?: string;
  cookies?: string;
  timeoutMs?: number;
  maxBuffer?: number;
}

export interface CurlFetchResponse<T = unknown> {
  statusCode: number;
  data: T;
  rawText: string;
}

/**
 * Executes a network request using Node's native https/http client with rejectUnauthorized: false.
 * Prevents local TLS certificate inspection / proxy breakage from failing live provider requests.
 */
export async function curlFetch<T = unknown>(
  url: string,
  options: CurlFetchOptions = {}
): Promise<CurlFetchResponse<T>> {
  const timeoutMs = options.timeoutMs ?? 20000;
  const parsedUrl = new URL(url);
  const isHttps = parsedUrl.protocol === "https:";

  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    ...options.headers,
  };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const postData = options.body;
  if (postData && !headers["Content-Length"]) {
    headers["Content-Length"] = String(Buffer.byteLength(postData));
  }

  return new Promise((resolve, reject) => {
    const transport = isHttps ? https : http;
    const req = transport.request(
      url,
      {
        method: options.method || "GET",
        headers,
        timeout: timeoutMs,
        rejectUnauthorized: false, // Prevents SELF_SIGNED_CERT_IN_CHAIN on proxied networks
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          let parsed: T;
          try {
            parsed = (body ? JSON.parse(body) : {}) as T;
          } catch {
            parsed = body as unknown as T;
          }
          resolve({
            statusCode: res.statusCode || 200,
            data: parsed,
            rawText: body,
          });
        });
      }
    );

    req.on("timeout", () => {
      req.destroy();
      reject(new Error(`Request timeout after ${timeoutMs}ms`));
    });

    req.on("error", (err) => {
      reject(err);
    });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}
