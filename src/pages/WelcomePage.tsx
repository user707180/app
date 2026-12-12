import { Navigate } from "react-router";
import { useAuth } from "../auth/useAuth";
import { AuthLayout } from "../components/AuthLayout";
import { LogoutButton } from "../components/LogoutButton";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function WelcomePage() {
  useDocumentTitle("Welcome");
  const { user } = useAuth();
  if (!user) return null; // RequireAuth guarantees a user; this satisfies TypeScript

  // Admins have no use for this page.
  if (user.role === "admin") return <Navigate to="/projects" replace />;

  return (
    <AuthLayout
      title={`Welcome, ${user.name}`}
      subtitle={`You're signed in as ${user.username}.`}
    >
      <LogoutButton />
    </AuthLayout>
  );
}
