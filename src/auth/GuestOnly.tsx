import { Navigate, Outlet, useLocation } from "react-router";
import { PageLoader } from "../components/PageLoader";
import { readFromState, resolvePostLoginPath } from "./routing";
import { useAuth } from "./useAuth";

export function GuestOnly() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") return <PageLoader />;

  // Signed in (including the moment right after a successful login):
  // go back to where they were headed, or to their home screen.
  if (status === "authenticated" && user) {
    const target = resolvePostLoginPath(user, readFromState(location.state));
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
