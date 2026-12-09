import {
  AxiosError,
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from "axios";
import { describe, expect, it } from "vitest";
import { getApiErrorInfo } from "./errors";

function httpError(status: number, data?: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  return new AxiosError("failed", AxiosError.ERR_BAD_REQUEST, config, null, {
    status,
    statusText: "",
    headers: {},
    config,
    data,
  });
}

describe("getApiErrorInfo", () => {
  it("extracts Laravel field errors from a 422", () => {
    const info = getApiErrorInfo(
      httpError(422, {
        message: "Invalid.",
        errors: { email: ["Wrong credentials."] },
      }),
    );
    expect(info.status).toBe(422);
    expect(info.fieldErrors).toEqual({ email: ["Wrong credentials."] });
  });

  it("gives a friendly message for rate limiting", () => {
    expect(getApiErrorInfo(httpError(429)).message).toMatch(/too many/i);
  });

  it("treats a missing response as a network problem", () => {
    const info = getApiErrorInfo(new AxiosError("Network Error"));
    expect(info.status).toBeNull();
    expect(info.message).toMatch(/could not reach/i);
  });

  it("never shows server messages for 5xx errors", () => {
    const info = getApiErrorInfo(
      httpError(500, { message: "SQLSTATE[42S02] secret details" }),
    );
    expect(info.message).not.toContain("SQLSTATE");
  });

  it("handles errors that did not come from Axios", () => {
    expect(getApiErrorInfo(new Error("boom")).status).toBeNull();
  });
});
