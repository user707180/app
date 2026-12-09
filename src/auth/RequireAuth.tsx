import { Navigate, Outlet, useLocation } from "react-router";
import { PageLoader } from "../components/PageLoader";
import { useAuth } from "./useAuth";

/** Everything inside needs a signed-in user. */
export function RequireAuth() {
  const { status, signOutReason } = useAuth();
  const location = useLocation();

  // A stored token is still being checked: don't flash the login page.
  if (status === "loading") return <PageLoader />;

  if (status === "unauthenticated") {
    // After a deliberate logout, start fresh. Otherwise remember where the
    // user was heading so login can bring them back.
    const state =
      signOutReason === "manual"
        ? undefined
        : {
            from: location.pathname + location.search,
            expired: signOutReason === "expired",
          };
    return <Navigate to="/login" replace state={state} />;
  }

  return <Outlet />;
}
