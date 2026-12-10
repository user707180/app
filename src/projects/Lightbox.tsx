import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import type { ProjectFile } from "../api/types";
import { Button } from "../components/Button";
import { useModal } from "../components/useModal";
import { ImageActions, type FileActions } from "./ImageActions";
import { describePosition } from "./slots";
import { formatFileSize } from "./utils";

interface LightboxProps {
  images: ProjectFile[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Every image in the project, so a move can tell whether the target is taken. */
  allFiles: readonly ProjectFile[];
  actions: FileActions;
}

export function Lightbox({
  images,
  index,
  onIndexChange,
  onClose,
  allFiles,
  actions,
}: LightboxProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const { dialogRef, onKeyDown } = useModal({
    onClose,
    initialFocusRef: closeRef,
  });
  const file = images[index];
  const hasPrevious = index > 0;
  const hasNext = index < images.length - 1;

  // Previous/Next disable themselves at either end. If focus was on the button
  // that just disabled itself, it can no longer receive keys (Escape, arrows),
  // so move focus to the dialog itself.
  useEffect(() => {
    const active = document.activeElement;
    const usable =
      active instanceof HTMLElement &&
      dialogRef.current?.contains(active) === true &&
      !active.matches(":disabled");
    if (!usable) dialogRef.current?.focus();
  }, [index, dialogRef]);

  if (!file) return null;

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    onKeyDown(event);
    // Arrow keys move the caret while typing a slot number; they must not flip images.
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === "ArrowLeft" && hasPrevious) onIndexChange(index - 1);
    if (event.key === "ArrowRight" && hasNext) onIndexChange(index + 1);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onKeyDown={handleKeyDown}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="motion-safe:animate-fade-in flex max-h-full w-full max-w-4xl flex-col gap-3 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-4 shadow-xl outline-none dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-sm font-medium">
              {file.original_name}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {describePosition(file.position)} · {formatFileSize(file.size)} ·{" "}
              {index + 1} / {images.length}
            </p>
          </div>
          <Button ref={closeRef} variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded bg-neutral-100 dark:bg-neutral-950">
          {/* The whole image, uncropped, at the size the screen allows */}
          <img
            key={file.id}
            src={file.url}
            alt={file.original_name}
            className="max-h-[50vh] w-auto max-w-full object-contain"
          />
        </div>

        {/* key: typed text and error messages belong to ONE image */}
        <ImageActions
          key={file.id}
          file={file}
          allFiles={allFiles}
          actions={actions}
        />

        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={!hasPrevious}
              onClick={() => onIndexChange(index - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              disabled={!hasNext}
              onClick={() => onIndexChange(index + 1)}
            >
              Next
            </Button>
          </div>
          <a
            href={file.url}
            target="_blank"
            rel="noreferrer"
            className="text-sm underline"
          >
            Open original
          </a>
        </div>
      </div>
    </div>
  );
}
