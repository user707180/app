import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  fetchMe,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from "../api/auth";
import { setUnauthorizedHandler } from "../api/client";
import type { LoginPayload, RegisterPayload, User } from "../api/types";
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
  type SignOutReason,
} from "./authContext";
import { clearToken, getToken, setToken } from "./tokenStorage";
import { useQueryClient } from "@tanstack/react-query";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  // With a stored token we must ask the API who we are before deciding.
  const [status, setStatus] = useState<AuthStatus>(() =>
    getToken() ? "loading" : "unauthenticated",
  );
  const [signOutReason, setSignOutReason] = useState<SignOutReason>(null);

  // A 401 anywhere in the app ends the session (the client already cleared the token).
  useEffect(() => {
    setUnauthorizedHandler(() => {
      queryClient.clear();
      setUser(null);
      setStatus("unauthenticated");
      setSignOutReason("expired");
    });
    return () => setUnauthorizedHandler(null);
  }, [queryClient]);

  // On first load, restore the session from the stored token.
  useEffect(() => {
    if (!getToken()) return undefined;
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setStatus("authenticated");
      })
      .catch(() => {
        // A 401 is handled by the client above (and sets the reason). Any
        // other failure (e.g. offline) just shows the login page and keeps the token.
        if (!cancelled) setStatus("unauthenticated");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startSession = useCallback((nextUser: User, token: string) => {
    setToken(token);
    setUser(nextUser);
    setStatus("authenticated");
    setSignOutReason(null);
    return nextUser;
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const result = await loginRequest(payload);
      return startSession(result.user, result.token);
    },
    [startSession],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const result = await registerRequest(payload);
      return startSession(result.user, result.token);
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {
      // The token may already be invalid; we log out locally regardless.
    }
    clearToken();
    queryClient.clear();
    setUser(null);
    setStatus("unauthenticated");
    setSignOutReason("manual");
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, signOutReason, login, register, logout }),
    [status, user, signOutReason, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
