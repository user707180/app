import type { ReactNode } from "react";
import { Link } from "react-router";

export function BackLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="text-sm text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
    >
      <span aria-hidden="true">← </span>
      {children}
    </Link>
  );
}
