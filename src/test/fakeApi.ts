import {
  AxiosError,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from "axios";
import { initApiClient } from "../api/client";

export interface FakeReply {
  status: number;
  data?: unknown;
}
export type FakeHandler = (config: InternalAxiosRequestConfig) => FakeReply;

/** Handlers are keyed like "GET /me" or "POST /login". Unknown routes return 404. */
export function installFakeApi(handlers: Record<string, FakeHandler>): void {
  const client = initApiClient("https://api.test/api/v1");

  const adapter: AxiosAdapter = async (config) => {
    const key = `${(config.method ?? "get").toUpperCase()} ${config.url}`;
    const reply = handlers[key]?.(config) ?? {
      status: 404,
      data: { message: `No fake handler for ${key}` },
    };
    const response = {
      data: reply.data ?? {},
      status: reply.status,
      statusText: "",
      headers: {},
      config,
    };
    if (reply.status >= 400) {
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

  client.defaults.adapter = adapter;
}

/** The parsed JSON body of a request (Axios has already turned it into a string). */
export function jsonBody(config: InternalAxiosRequestConfig): unknown {
  return typeof config.data === "string"
    ? (JSON.parse(config.data) as unknown)
    : config.data;
}
