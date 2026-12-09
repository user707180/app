import { Navigate } from "react-router";
import { useAuth } from "../auth/useAuth";
import { Button } from "../components/Button";
import { ThemeToggle } from "../components/ThemeToggle";

export default function HomePage() {
  const { status, user, logout } = useAuth();

  if (status === "loading") return <p className="p-6 text-sm">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-start justify-center gap-4 p-6">
      <ThemeToggle />
      <p>
        Signed in as <strong>{user.name}</strong> ({user.role})
      </p>
      <Button variant="secondary" onClick={() => void logout()}>
        Log out
      </Button>
    </main>
  );
}
