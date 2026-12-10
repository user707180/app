import { useDraggable, useDroppable } from "@dnd-kit/react";
import { useCallback, useState } from "react";
import type { ProjectFile } from "../api/types";
import { dropIdForPosition, fileDragId } from "../uploads/dropIds";
import { SLOT_ASPECT } from "./slotStyles";
import { MAX_SLOT_POSITION } from "./slots";

interface SlotTileProps {
  /** 0 = preview. */
  position: number;
  /** Short text on the tile: the slot number, or "Preview". */
  badge: string;
  /** Full name for screen readers: "Slot 7", "Preview". */
  name: string;
  files: ProjectFile[];
  onOpen: (file: ProjectFile) => void;
}

/** A slot that holds at least one uploaded image. Empty slots use EmptySlotTile. */
export function SlotTile(props: SlotTileProps) {
  const [first] = props.files;
  if (!first) return null;
  return <FilledTile {...props} first={first} />;
}

function FilledTile({
  position,
  badge,
  name,
  files,
  first,
  onOpen,
}: SlotTileProps & { first: ProjectFile }) {
  const drag = useDraggable({ id: fileDragId(first.id) });
  // Numbered slots accept drops (that's how a swap happens). Preview images
  // and out-of-range ones don't; the Preview tile is the preview's drop target.
  const droppable = position >= 1 && position <= MAX_SLOT_POSITION;
  const drop = useDroppable({
    id: droppable ? dropIdForPosition(position) : `inert-${first.id}`,
    disabled: !droppable,
  });

  const dragRef = drag.ref;
  const dropRef = drop.ref;
  // One element is both draggable and a drop target, so it needs both refs.
  const setRefs = useCallback(
    (element: Element | null) => {
      dragRef(element);
      dropRef(element);
    },
    [dragRef, dropRef],
  );

  const extra = files.length - 1;
  return (
    <li
      ref={setRefs}
      className={`select-none ${drag.isDragging ? "opacity-40" : ""}`}
    >
      <button
        type="button"
        onClick={() => onOpen(first)}
        aria-label={`${name}: ${first.original_name}${extra > 0 ? `, and ${extra} more in this slot` : ""}`}
        className={`group relative block w-full overflow-hidden rounded-md bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:bg-neutral-800 dark:focus-visible:outline-white ${SLOT_ASPECT} ${
          drop.isDropTarget && !drag.isDragging ? "ring-2 ring-blue-500" : ""
        }`}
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
      draggable={false} // otherwise the browser's own image drag competes with ours
      onError={() => setFailed(true)}
      // Cropped to fill the slot; the viewer shows the whole image.
      className="size-full object-cover transition-transform duration-200 motion-safe:group-hover:scale-105"
    />
  );
}
