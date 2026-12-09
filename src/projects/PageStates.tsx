import { BackLink } from "../components/BackLink";
import { Button } from "../components/Button";
import { FormAlert } from "../components/FormAlert";

export function BlockSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-3">
      <div className="h-8 w-1/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-4 w-2/3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );
}

export function ProjectNotFound() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold tracking-tight">
        Project not found
      </h1>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        It may have been deleted, or its slug may have changed.
      </p>
      <BackLink to="/projects">Back to projects</BackLink>
    </div>
  );
}

export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="space-y-3">
      <FormAlert message={message} />
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
