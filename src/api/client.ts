import axios, { type AxiosInstance } from "axios";
import { clearToken, getToken } from "../auth/tokenStorage";

let instance: AxiosInstance | undefined;
let onUnauthorized: (() => void) | null = null;
let onForbidden: (() => void) | null = null;

/**
 * Builds an Axios instance for the given API base URL.
 * Kept separate from the singleton below so tests can create their own.
 */
export function createApiClient(baseURL: string): AxiosInstance {
  const client = axios.create({
    baseURL,
    // Laravel needs this to answer with JSON errors instead of redirects.
    // Content-Type is deliberately NOT set: Axios picks JSON for objects and
    // lets the browser add the multipart boundary for FormData uploads.
    headers: { Accept: "application/json" },
  });

  // Attach the token to every request.
  client.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.set("Authorization", `Bearer ${token}`);
    return config;
  });

  // An expired or revoked token means the session is over.
  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      // Only react if we actually had a token. After the first 401 the token
      // is cleared, so parallel failing requests trigger this just once.
      if (axios.isAxiosError(error) && getToken()) {
        const status = error.response?.status;
        if (status === 401) {
          clearToken();
          onUnauthorized?.();
        } else if (status === 403) {
          onForbidden?.();
        }
      }
      return Promise.reject(error);
    },
  );

  return client;
}

/** Called once at startup, after config.json is loaded. */
export function initApiClient(baseURL: string): AxiosInstance {
  instance = createApiClient(baseURL);
  return instance;
}

export function apiClient(): AxiosInstance {
  if (!instance) throw new Error("API client used before initApiClient()");
  return instance;
}

/** AuthProvider registers itself here to learn about expired sessions. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

/** AuthProvider registers here to re-check the user's role after a 403. */
export function setForbiddenHandler(handler: (() => void) | null): void {
  onForbidden = handler;
}
