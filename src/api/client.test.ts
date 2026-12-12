import {
  AxiosError,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getToken, setToken } from "../auth/tokenStorage";
import {
  createApiClient,
  setForbiddenHandler,
  setUnauthorizedHandler,
} from "./client";

/** A fake network layer: no real requests, full control over the status. */
function fakeAdapter(
  status: number,
  onRequest?: (config: InternalAxiosRequestConfig) => void,
): AxiosAdapter {
  return async (config) => {
    onRequest?.(config);
    const response = { data: {}, status, statusText: "", headers: {}, config };
    if (status >= 400) {
      throw new AxiosError(
        "Request failed",
        AxiosError.ERR_BAD_REQUEST,
        config,
        null,
        response,
      );
    }
    return response;
  };
}

describe("api client", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    setUnauthorizedHandler(null);
    setForbiddenHandler(null);
  });

  it("sends no Authorization header when logged out", async () => {
    let header: unknown;
    const client = createApiClient("https://api.test/api/v1");
    client.defaults.adapter = fakeAdapter(
      200,
      (c) => (header = c.headers.get("Authorization")),
    );
    await client.get("/projects");
    expect(header).toBeFalsy();
  });

  it("sends the bearer token when logged in", async () => {
    setToken("abc123");
    let header: unknown;
    const client = createApiClient("https://api.test/api/v1");
    client.defaults.adapter = fakeAdapter(
      200,
      (c) => (header = c.headers.get("Authorization")),
    );
    await client.get("/me");
    expect(header).toBe("Bearer abc123");
  });

  it("clears the token and notifies on a 401 while logged in", async () => {
    setToken("expired");
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    const client = createApiClient("https://api.test/api/v1");
    client.defaults.adapter = fakeAdapter(401);

    await expect(client.get("/me")).rejects.toThrow();
    expect(getToken()).toBeNull();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("ignores a 401 when there was no token", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    const client = createApiClient("https://api.test/api/v1");
    client.defaults.adapter = fakeAdapter(401);

    await expect(client.get("/me")).rejects.toThrow();
    expect(handler).not.toHaveBeenCalled();
  });

  it("keeps the token on other errors such as 422", async () => {
    setToken("valid");
    const client = createApiClient("https://api.test/api/v1");
    client.defaults.adapter = fakeAdapter(422);

    await expect(client.post("/projects", {})).rejects.toThrow();
    expect(getToken()).toBe("valid");
  });

  it("reports a 403 while logged in, and keeps the session", async () => {
    setToken("valid");
    const handler = vi.fn();
    setForbiddenHandler(handler);
    const client = createApiClient("https://api.test/api/v1");
    client.defaults.adapter = fakeAdapter(403);

    await expect(client.post("/projects", {})).rejects.toThrow();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(getToken()).toBe("valid"); // a 403 is not a logout
  });

  it("ignores a 403 when there was no token", async () => {
    const handler = vi.fn();
    setForbiddenHandler(handler);
    const client = createApiClient("https://api.test/api/v1");
    client.defaults.adapter = fakeAdapter(403);

    await expect(client.get("/users")).rejects.toThrow();
    expect(handler).not.toHaveBeenCalled();
  });
});
