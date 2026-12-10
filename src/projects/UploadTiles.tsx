import { useDroppable } from "@dnd-kit/react";
import { dropIdForPosition } from "../uploads/dropIds";
import { isBusy, type StagedFile } from "../uploads/staged";
import { SLOT_ASPECT } from "./slotStyles";

interface EmptySlotTileProps {
  /** 0 = the preview area. */
  position: number;
  badge: string;
  name: string;
  /** An image is selected and waiting for a slot. */
  armed: boolean;
  onPlace: (position: number) => void;
}

/** An empty slot: a drop target for dragging, and a button for clicking. */
export function EmptySlotTile({
  position,
  badge,
  name,
  armed,
  onPlace,
}: EmptySlotTileProps) {
  const { ref, isDropTarget } = useDroppable({
    id: dropIdForPosition(position),
  });

  const look = isDropTarget
    ? "border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300"
    : armed
      ? "border-blue-400 text-blue-600 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
      : "border-neutral-300 text-neutral-400 hover:border-neutral-500 hover:text-neutral-600 dark:border-neutral-700 dark:text-neutral-600 dark:hover:border-neutral-500 dark:hover:text-neutral-400";

  return (
    <li>
      <button
        ref={ref}
        type="button"
        onClick={() => onPlace(position)}
        className={`${SLOT_ASPECT} flex w-full items-center justify-center rounded-md border border-dashed text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-white ${look}`}
      >
        <span aria-hidden="true">{armed ? "Place here" : badge}</span>
        <span className="sr-only">{name}, empty</span>
        <span className="sr-only">
          {armed
            ? "Place the selected image here"
            : "Choose an image for this slot"}
        </span>
      </button>
    </li>
  );
}

interface PendingTileProps {
  item: StagedFile;
  badge: string;
  name: string;
  onUnassign: (id: string) => void;
}

/** A chosen image waiting in a slot. Clicking it takes it back out. */
export function PendingTile({
  item,
  badge,
  name,
  onUnassign,
}: PendingTileProps) {
  const busy = isBusy(item);

  return (
    <li>
      <button
        type="button"
        disabled={busy}
        onClick={() => onUnassign(item.id)}
        aria-label={
          busy
            ? `${name}: ${item.file.name}, uploading`
            : `${name}: ${item.file.name}, pending upload. Activate to take it out of this slot.`
        }
        className={`${SLOT_ASPECT} relative block w-full overflow-hidden rounded-md outline-2 -outline-offset-2 outline-blue-500 outline-dashed focus-visible:outline-solid`}
      >
        <img
          src={item.previewUrl}
          alt=""
          className="size-full object-cover opacity-80"
        />
        <span
          aria-hidden="true"
          className="absolute top-1.5 left-1.5 rounded bg-blue-600 px-1.5 py-0.5 text-xs font-medium text-white"
        >
          {badge}
        </span>
        {item.status === "queued" && <Overlay text="Waiting…" />}
        {item.status === "uploading" && (
          <span
            role="progressbar"
            aria-label={`Uploading ${item.file.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={item.progress}
            className="absolute inset-x-0 bottom-0 h-1.5 bg-black/30"
          >
            <span
              className="block h-full bg-blue-500"
              style={{ width: `${item.progress}%` }}
            />
          </span>
        )}
        {item.status === "error" && <Overlay text="Failed" tone="error" />}
      </button>
    </li>
  );
}

function Overlay({ text, tone }: { text: string; tone?: "error" }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute inset-x-0 bottom-0 px-1.5 py-1 text-center text-xs font-medium text-white ${
        tone === "error" ? "bg-red-600/90" : "bg-black/60"
      }`}
    >
      {text}
    </span>
  );
}
