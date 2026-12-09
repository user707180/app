export interface AppConfig {
  /** Laravel API base URL without a trailing slash, e.g. https://api.mydomain.com/api/v1 */
  apiBaseUrl: string;
}

/** Validates untrusted JSON, so a bad config.json fails loudly at startup. */
export function parseConfig(raw: unknown): AppConfig {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("Config must be a JSON object");
  }
  const value = (raw as Record<string, unknown>).apiBaseUrl;
  if (typeof value !== "string" || !/^https?:\/\//.test(value)) {
    throw new Error('Config "apiBaseUrl" must be an http(s) URL');
  }
  return { apiBaseUrl: value.replace(/\/+$/, "") };
}

let cached: Promise<AppConfig> | undefined;

/** Loads the config once; later callers share the same promise. */
export function loadConfig(): Promise<AppConfig> {
  cached ??= readConfig();
  return cached;
}

async function readConfig(): Promise<AppConfig> {
  // Local dev: the URL comes from .env.development (staging API).
  if (import.meta.env.DEV) {
    return parseConfig({ apiBaseUrl: import.meta.env.VITE_API_BASE_URL });
  }
  // Deployed: deploy.sh writes config.json next to index.html. "no-store"
  // makes sure the browser never reuses an outdated copy.
  const response = await fetch("/config.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load config.json (HTTP ${response.status})`);
  }
  return parseConfig(await response.json());
}
