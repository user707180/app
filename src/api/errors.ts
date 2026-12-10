import axios from "axios";

export interface ApiErrorInfo {
  /** HTTP status, or null when no response arrived (offline, CORS, DNS...). */
  status: number | null;
  /** A message that is safe to show to the user. */
  message: string;
  /** Laravel validation errors keyed by field name (422 only). */
  fieldErrors: Record<string, string[]>;
}

const GENERIC = "Something went wrong. Please try again.";

function parseFieldErrors(raw: unknown): Record<string, string[]> {
  if (typeof raw !== "object" || raw === null) return {};
  const result: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(raw)) {
    if (Array.isArray(messages)) {
      result[field] = messages.filter(
        (m): m is string => typeof m === "string",
      );
    }
  }
  return result;
}

export function getApiErrorInfo(error: unknown): ApiErrorInfo {
  if (!axios.isAxiosError(error)) {
    return { status: null, message: GENERIC, fieldErrors: {} };
  }

  const response = error.response;
  if (!response) {
    // A CORS block also lands here: the browser hides the details from JS.
    return {
      status: null,
      message:
        "Could not reach the server. Check your connection and try again.",
      fieldErrors: {},
    };
  }

  const body = (response.data ?? {}) as { message?: unknown; errors?: unknown };
  const serverMessage =
    typeof body.message === "string" && body.message ? body.message : null;
  const status = response.status;

  if (status === 422) {
    return {
      status,
      message: serverMessage ?? "Please check the highlighted fields.",
      fieldErrors: parseFieldErrors(body.errors),
    };
  }

  const messages: Record<number, string> = {
    401: "Your session has expired. Please log in again.",
    403: "You are not allowed to do that.",
    404: serverMessage ?? "Not found.",
    413: "The server rejected this file because it is too large.",
    429: "Too many attempts. Please wait a minute and try again.",
  };

  // 5xx: never show server messages, they can leak internals.
  const message =
    status >= 500
      ? "The server had a problem. Please try again later."
      : (messages[status] ?? serverMessage ?? GENERIC);

  return { status, message, fieldErrors: {} };
}
