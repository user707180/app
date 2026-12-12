import { Button } from "./Button";

interface PaginationProps {
  page: number;
  lastPage: number;
  total: number;
  /** What is being counted, e.g. "projects" or "users". */
  itemLabel?: string;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  lastPage,
  total,
  itemLabel = "projects",
  onPageChange,
}: PaginationProps) {
  if (lastPage <= 1) return null; // a single page needs no controls

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex items-center justify-between text-sm"
    >
      <p className="text-neutral-500 dark:text-neutral-400">
        Page {page} of {lastPage} · {total} {itemLabel}
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
