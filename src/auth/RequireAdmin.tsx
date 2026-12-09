import { Outlet } from "react-router";
import NotAllowedPage from "../pages/NotAllowedPage";
import { useAuth } from "./useAuth";

/** Must sit inside <RequireAuth>, so a user is always present here. */
export function RequireAdmin() {
  const { user } = useAuth();
  if (user?.role !== "admin") return <NotAllowedPage />;
  return <Outlet />;
}
