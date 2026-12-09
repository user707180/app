import { Navigate } from "react-router";
import { homePathFor } from "../auth/routing";
import { useAuth } from "../auth/useAuth";

/** "/" has no content: it sends each kind of user to their own start page. */
export default function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={homePathFor(user)} replace />;
}
