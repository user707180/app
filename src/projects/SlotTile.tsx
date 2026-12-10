import { useState } from "react";
import type { ProjectFile } from "../api/types";
import { SLOT_ASPECT } from "./slotStyles";

interface SlotTileProps {
  /** Short text on the tile: the slot number, or "Preview". */
  badge: string;
  /** Full name for screen readers: "Slot 7", "Preview". */
  name: string;
  files: ProjectFile[];
  onOpen: (file: ProjectFile) => void;
}

/** One list item: an empty slot, or a slot with its image. */
export function SlotTile({ badge, name, files, onOpen }: SlotTileProps) {
  const [first] = files;

  if (!first) {
    return (
      <li>
        <div
          className={`${SLOT_ASPECT} flex items-center justify-center rounded-md border border-dashed border-neutral-300 text-sm text-neutral-400 dark:border-neutral-700 dark:text-neutral-600`}
        >
          <span aria-hidden="true">{badge}</span>
          <span className="sr-only">{name}, empty</span>
        </div>
      </li>
    );
  }

  const extra = files.length - 1;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(first)}
        aria-label={`${name}: ${first.original_name}${extra > 0 ? `, and ${extra} more in this slot` : ""}`}
        className={`group relative block w-full overflow-hidden rounded-md bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:bg-neutral-800 dark:focus-visible:outline-white ${SLOT_ASPECT}`}
      >
        {/* key: a replaced image gets fresh error state */}
        <SlotImage key={first.id} file={first} />
        <span
          aria-hidden="true"
          className="absolute top-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-xs font-medium text-white"
        >
          {badge}
        </span>
        {files.length > 1 && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 rounded bg-amber-400 px-1.5 py-0.5 text-xs font-medium text-black"
          >
            {files.length} images
          </span>
        )}
      </button>
    </li>
  );
}

function SlotImage({ file }: { file: ProjectFile }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="flex size-full items-center justify-center p-2 text-center text-xs text-neutral-500">
        Can't load image
      </span>
    );
  }

  return (
    <img
      src={file.url}
      alt="" // decorative: the button's label already names it
      loading="lazy" // off-screen images only load as they scroll into view
      decoding="async"
      onError={() => setFailed(true)}
      // Cropped to fill the slot; the viewer shows the whole image.
      className="size-full object-cover transition-transform duration-200 motion-safe:group-hover:scale-105"
    />
  );
}
