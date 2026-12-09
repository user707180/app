import { createContext } from "react";
import type { LoginPayload, RegisterPayload, User } from "../api/types";

/** "loading" = a stored token is being checked against /me. */
export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

/**
 * Why the user is signed out:
 *  - "manual":  they pressed Log out (no "expired" notice, no return-to-page)
 *  - "expired": the API rejected their token (401)
 *  - null:      never signed in during this page load
 */
export type SignOutReason = "manual" | "expired" | null;

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  signOutReason: SignOutReason;
  login(payload: LoginPayload): Promise<User>;
  register(payload: RegisterPayload): Promise<User>;
  logout(): Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
