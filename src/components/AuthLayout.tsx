import type { ReactNode } from "react";
import { ThemeToggle } from "./ThemeToggle";

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center p-6">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      {/* motion-safe: skipped for people who prefer reduced motion */}
      <div className="motion-safe:animate-fade-in w-full max-w-sm">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {subtitle}
          </p>
        )}
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
