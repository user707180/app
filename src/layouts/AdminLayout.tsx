import { Link, Outlet } from "react-router";
import { useAuth } from "../auth/useAuth";
import { LogoutButton } from "../components/LogoutButton";
import { ThemeToggle } from "../components/ThemeToggle";

export function AdminLayout() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/projects" className="font-semibold tracking-tight">
            Project manager
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="hidden text-sm text-neutral-500 sm:inline dark:text-neutral-400">
              {user?.name}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="motion-safe:animate-fade-in mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
