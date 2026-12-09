import { QueryClient } from "@tanstack/react-query";
import { getApiErrorInfo } from "./errors";

/** Client errors (4xx) won't fix themselves, so only retry network/server problems. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  const { status } = getApiErrorInfo(error);
  if (status !== null && status < 500) return false;
  return failureCount < 2;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: shouldRetry, staleTime: 30_000 } },
  });
}
