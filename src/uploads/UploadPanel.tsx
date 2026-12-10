import { useDraggable } from "@dnd-kit/react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
} from "react";
import { Button } from "../components/Button";
import { SLOT_ASPECT } from "../projects/slotStyles";
import { formatFileSize } from "../projects/utils";
import { describeStagedPosition, isBusy, type StagedFile } from "./staged";
import type { UploadQueue } from "./useUploadQueue";
import { ACCEPT_ATTRIBUTE } from "./validation";

interface UploadPanelProps {
  queue: UploadQueue;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const hasFiles = (event: ReactDragEvent) =>
  event.dataTransfer.types.includes("Files");

export function UploadPanel({ queue, selectedId, onSelect }: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const { items, rejected, run, isRunning, counts } = queue;
  const selected = items.find((item) => item.id === selectedId) ?? null;

  function handleChosen(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // so choosing the same file again still triggers a change
    queue.addFiles(files);
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    setDragOver(false);
    queue.addFiles(Array.from(event.dataTransfer.files));
  }

  return (
    <section
      aria-labelledby="upload-heading"
      className="mt-8 rounded-lg border border-neutral-200 p-4 dark:border-neutral-800"
    >
      <h2 id="upload-heading" className="text-sm font-semibold">
        Upload images
      </h2>

      {/* Files dragged in from the desktop use the browser's own drag events */}
      <div
        onDragOver={(event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setDragOver(false);
        }}
        onDrop={handleDrop}
        className={`mt-3 flex flex-col items-center gap-2 rounded-md border border-dashed p-6 text-center text-sm transition-colors ${
          dragOver
            ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40"
            : "border-neutral-300 dark:border-neutral-700"
        }`}
      >
        <p>Drop images here, or</p>
        <Button variant="secondary" onClick={() => inputRef.current?.click()}>
          Choose images
        </Button>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          JPG, PNG, GIF or WebP, up to 5 MB each. Images are uploaded untouched.
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT_ATTRIBUTE}
        aria-label="Choose image files"
        tabIndex={-1}
        className="hidden"
        onChange={handleChosen}
      />

      {rejected.length > 0 && (
        <div
          role="alert"
          className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium">
              {rejected.length === 1
                ? "1 file wasn't added"
                : `${rejected.length} files weren't added`}
            </p>
            <button
              type="button"
              onClick={queue.dismissRejected}
              className="text-xs underline"
            >
              Dismiss
            </button>
          </div>
          <ul className="mt-1 list-disc pl-5">
            {rejected.map((entry, index) => (
              <li key={`${entry.name}-${index}`}>
                <span className="font-medium">{entry.name}</span>:{" "}
                {entry.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {items.length > 0 && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">
              Ready to upload ({items.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={counts.unassigned === 0 || isRunning}
                onClick={queue.fillFreeSlots}
              >
                Fill free slots
              </Button>
              <Button
                variant="secondary"
                disabled={counts.removable === 0 || isRunning}
                onClick={queue.clear}
              >
                Clear
              </Button>
              {isRunning && (
                <Button variant="secondary" onClick={queue.cancelUpload}>
                  Cancel
                </Button>
              )}
              <Button
                isLoading={isRunning}
                disabled={counts.uploadable === 0}
                onClick={() => void queue.startUpload()}
              >
                {isRunning
                  ? "Uploading…"
                  : `Upload ${counts.uploadable} ${counts.uploadable === 1 ? "image" : "images"}`}
              </Button>
            </div>
          </div>

          {selected && (
            <p className="mt-3 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
              Choose a slot below for <strong>{selected.file.name}</strong>.
              Select the image again to cancel.
            </p>
          )}

          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {items.map((item) => (
              <StagedThumb
                key={item.id}
                item={item}
                selected={item.id === selectedId}
                onSelect={onSelect}
                onRemove={queue.remove}
              />
            ))}
          </ul>

          <div className="mt-3 space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
            {run && (
              <p role="status">
                Uploading {Math.min(run.done + 1, run.total)} of {run.total}…
              </p>
            )}
            {!isRunning && counts.failed > 0 && (
              <p role="status" className="text-red-600 dark:text-red-400">
                {counts.failed} failed. Press Upload to try again.
              </p>
            )}
            {counts.unassigned > 0 && (
              <p>
                {counts.unassigned} without a slot will stay here. Drag them
                onto a slot, select one and click a slot, or use "Fill free
                slots".
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

interface StagedThumbProps {
  item: StagedFile;
  selected: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}

function StagedThumb({ item, selected, onSelect, onRemove }: StagedThumbProps) {
  const busy = isBusy(item);
  const { ref, isDragging } = useDraggable({ id: item.id, disabled: busy });
  const position = describeStagedPosition(item.position);

  return (
    <li
      ref={ref}
      className={`relative rounded-md border p-1 select-none ${
        selected
          ? "border-blue-500 ring-2 ring-blue-500"
          : "border-neutral-200 dark:border-neutral-800"
      } ${isDragging ? "opacity-40" : ""} ${busy ? "" : "cursor-grab"}`}
    >
      <button
        type="button"
        aria-pressed={selected}
        disabled={busy}
        onClick={() => onSelect(item.id)}
        aria-label={`${item.file.name}, ${position}`}
        className="block w-full text-left"
      >
        <img
          src={item.previewUrl}
          alt=""
          draggable={false}
          className={`${SLOT_ASPECT} w-full rounded object-cover`}
        />
        <span className="mt-1 block truncate text-xs font-medium">
          {item.file.name}
        </span>
        <span className="block text-xs text-neutral-500 dark:text-neutral-400">
          {formatFileSize(item.file.size)} · {position}
        </span>
      </button>

      {item.status === "queued" && (
        <p className="mt-1 text-xs text-neutral-500">Waiting…</p>
      )}
      {item.status === "uploading" && (
        <span
          role="progressbar"
          aria-label={`Uploading ${item.file.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={item.progress}
          className="mt-1 block h-1.5 overflow-hidden rounded bg-neutral-200 dark:bg-neutral-800"
        >
          <span
            className="block h-full bg-blue-500"
            style={{ width: `${item.progress}%` }}
          />
        </span>
      )}
      {item.status === "error" && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
          {item.error}
        </p>
      )}

      {!busy && (
        <button
          type="button"
          data-no-drag
          aria-label={`Remove ${item.file.name}`}
          onClick={() => onRemove(item.id)}
          className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-sm leading-none text-white hover:bg-black/80"
        >
          ×
        </button>
      )}
    </li>
  );
}
