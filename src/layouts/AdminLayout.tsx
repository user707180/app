import { Link, NavLink, Outlet } from "react-router";
import { useAuth } from "../auth/useAuth";
import { LogoutButton } from "../components/LogoutButton";
import { ThemeToggle } from "../components/ThemeToggle";

// NavLink marks itself active for nested paths too, so "Projects" stays
// highlighted on a project's page.
const navClass = ({ isActive }: { isActive: boolean }) =>
  `transition-colors ${
    isActive
      ? "font-medium text-neutral-900 dark:text-white"
      : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
  }`;

export function AdminLayout() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/projects" className="font-semibold tracking-tight">
              Project manager
            </Link>
            <nav aria-label="Main" className="flex items-center gap-4 text-sm">
              <NavLink to="/projects" className={navClass}>
                Projects
              </NavLink>
              <NavLink to="/users" className={navClass}>
                Users
              </NavLink>
            </nav>
          </div>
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
