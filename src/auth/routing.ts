import type { User } from "../api/types";

/** Where each kind of user starts. */
export function homePathFor(user: User | null): string {
  if (!user) return "/login";
  return user.role === "admin" ? "/projects" : "/welcome";
}

/** Only in-app paths: no "//host" or "/\host" tricks. */
export function isSafeInternalPath(path: unknown): path is string {
  return (
    typeof path === "string" &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.startsWith("/\\")
  );
}

const AUTH_PATHS = ["/login", "/register"];

/**
 * After logging in, return to the page the user was sent away from, but only
 * if that page makes sense for them. Anything else falls back to their home.
 */
export function resolvePostLoginPath(user: User, from: unknown): string {
  if (!isSafeInternalPath(from)) return homePathFor(user);
  const [pathname = ""] = from.split(/[?#]/);
  if (AUTH_PATHS.includes(pathname)) return homePathFor(user);
  // Non-admins only have the welcome page.
  if (user.role !== "admin" && pathname !== "/welcome")
    return homePathFor(user);
  return from;
}

// Router location state is untyped, so read it defensively.
export function readFromState(state: unknown): unknown {
  return typeof state === "object" && state !== null && "from" in state
    ? state.from
    : undefined;
}

export function readExpiredFlag(state: unknown): boolean {
  return (
    typeof state === "object" &&
    state !== null &&
    "expired" in state &&
    state.expired === true
  );
}
