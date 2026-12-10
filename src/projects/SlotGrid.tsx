import { useMemo, useState } from "react";
import type { ProjectFile } from "../api/types";
import { Button } from "../components/Button";
import type { StagedFile } from "../uploads/staged";
import type { FileActions } from "./ImageActions";
import { Lightbox } from "./Lightbox";
import { SlotTile } from "./SlotTile";
import { SLOT_GRID } from "./slotStyles";
import {
  buildSlotLayout,
  flattenLayout,
  MAX_SLIDES,
  MAX_SLOT_POSITION,
  SLOTS_PER_SLIDE,
  slideCountForPosition,
  type Slide,
} from "./slots";
import { EmptySlotTile, PendingTile } from "./UploadTiles";

type OpenHandler = (file: ProjectFile) => void;

interface SlotGridProps {
  files: ProjectFile[];
  /** Everything in the upload tray; the grid shows the ones that have a slot. */
  staged: StagedFile[];
  /** An image is selected and waiting for a slot. */
  armed: boolean;
  onPlace: (position: number) => void;
  onUnassign: (id: string) => void;
  /** Move, replace and delete, offered in the viewer. */
  actions: FileActions;
  /** True right after a drag ends, so the drop doesn't also count as a click. */
  shouldIgnoreOpen: () => boolean;
}

interface Interaction {
  pending: Map<number, StagedFile[]>;
  armed: boolean;
  onOpen: OpenHandler;
  onPlace: (position: number) => void;
  onUnassign: (id: string) => void;
}

function groupByPosition(
  staged: readonly StagedFile[],
): Map<number, StagedFile[]> {
  const grouped = new Map<number, StagedFile[]>();
  for (const item of staged) {
    if (item.position === null) continue;
    grouped.set(item.position, [...(grouped.get(item.position) ?? []), item]);
  }
  return grouped;
}

export function SlotGrid({
  files,
  staged,
  armed,
  onPlace,
  onUnassign,
  actions,
  shouldIgnoreOpen,
}: SlotGridProps) {
  // How many slides the user asked to see. It can only extend the grid.
  const [minSlides, setMinSlides] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);

  const pending = useMemo(() => groupByPosition(staged), [staged]);

  // An image placed in slot 14 needs slide 2 to be visible, so the grid
  // grows to show every slide that holds an uploaded OR pending image.
  const layout = useMemo(() => {
    let highestPending = 0;
    for (const position of pending.keys()) {
      if (position <= MAX_SLOT_POSITION)
        highestPending = Math.max(highestPending, position);
    }
    return buildSlotLayout(
      files,
      Math.max(minSlides, slideCountForPosition(highestPending)),
    );
  }, [files, pending, minSlides]);

  const images = useMemo(() => flattenLayout(layout), [layout]);
  const openIndex =
    openId === null ? -1 : images.findIndex((file) => file.id === openId);

  const interaction: Interaction = {
    pending,
    armed,
    onOpen: (file) => {
      if (!shouldIgnoreOpen()) setOpenId(file.id);
    },
    onPlace,
    onUnassign,
  };

  // After a replacement the viewer should show the NEW image, not close.
  const lightboxActions: FileActions = {
    ...actions,
    onReplace: async (file, replacement) => {
      const saved = await actions.onReplace(file, replacement);
      setOpenId(saved.id);
      return saved;
    },
  };

  return (
    <div className="mt-8 space-y-10">
      {layout.hasDuplicates && (
        <p
          role="status"
          className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
        >
          Some slots hold more than one image. They're marked in amber.
        </p>
      )}

      <PreviewSection files={layout.preview} {...interaction} />

      {layout.slides.map((slide) => (
        <SlideSection key={slide.number} slide={slide} {...interaction} />
      ))}

      <Button
        variant="secondary"
        disabled={layout.slides.length >= MAX_SLIDES}
        onClick={() => setMinSlides(layout.slides.length + 1)}
      >
        + Add slide
      </Button>

      {layout.overflow.length > 0 && (
        <section aria-labelledby="overflow-heading">
          <h2 id="overflow-heading" className="mb-3 text-sm font-semibold">
            Beyond slide {MAX_SLIDES}
          </h2>
          <ul className={SLOT_GRID}>
            {layout.overflow.map((file) => (
              <SlotTile
                key={file.id}
                position={file.position}
                badge={String(file.position)}
                name={`Position ${file.position}`}
                files={[file]}
                onOpen={interaction.onOpen}
              />
            ))}
          </ul>
        </section>
      )}

      {openIndex >= 0 && (
        <Lightbox
          images={images}
          index={openIndex}
          onIndexChange={(next) => setOpenId(images[next]?.id ?? null)}
          onClose={() => setOpenId(null)}
          allFiles={files}
          actions={lightboxActions}
        />
      )}
    </div>
  );
}

function PreviewSection({
  files,
  pending,
  armed,
  onOpen,
  onPlace,
  onUnassign,
}: Interaction & { files: ProjectFile[] }) {
  return (
    <section aria-labelledby="preview-heading">
      <h2 id="preview-heading" className="mb-3 text-sm font-semibold">
        Preview{" "}
        <span className="font-normal text-neutral-500 dark:text-neutral-400">
          · not part of the slides
        </span>
      </h2>
      <ul className={SLOT_GRID}>
        {files.map((file) => (
          <SlotTile
            key={file.id}
            position={0}
            badge="Preview"
            name="Preview"
            files={[file]}
            onOpen={onOpen}
          />
        ))}
        {(pending.get(0) ?? []).map((item) => (
          <PendingTile
            key={item.id}
            item={item}
            badge="Preview"
            name="Preview"
            onUnassign={onUnassign}
          />
        ))}
        {/* Always one empty tile left: several previews are allowed */}
        <EmptySlotTile
          position={0}
          badge="Preview"
          name="Preview"
          armed={armed}
          onPlace={onPlace}
        />
      </ul>
    </section>
  );
}

function SlideSection({
  slide,
  pending,
  armed,
  onOpen,
  onPlace,
  onUnassign,
}: Interaction & { slide: Slide }) {
  const filled = slide.slots.filter((slot) => slot.files.length > 0).length;
  const pendingCount = slide.slots.filter(
    (slot) => slot.files.length === 0 && pending.has(slot.position),
  ).length;
  const headingId = `slide-${slide.number}-heading`;

  return (
    <section aria-labelledby={headingId}>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id={headingId} className="text-sm font-semibold">
          Slide {slide.number}{" "}
          <span className="font-normal text-neutral-500 dark:text-neutral-400">
            · slots {slide.firstPosition}–{slide.lastPosition}
          </span>
        </h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {filled} / {SLOTS_PER_SLIDE} filled
          {pendingCount > 0 && ` · ${pendingCount} pending`}
        </p>
      </div>
      <ol className={SLOT_GRID}>
        {slide.slots.map((slot) => {
          const name = `Slot ${slot.position}`;
          const badge = String(slot.position);
          const pendingHere = pending.get(slot.position)?.[0];

          if (slot.files.length > 0) {
            return (
              <SlotTile
                key={slot.position}
                position={slot.position}
                badge={badge}
                name={name}
                files={slot.files}
                onOpen={onOpen}
              />
            );
          }
          if (pendingHere) {
            return (
              <PendingTile
                key={slot.position}
                item={pendingHere}
                badge={badge}
                name={name}
                onUnassign={onUnassign}
              />
            );
          }
          return (
            <EmptySlotTile
              key={slot.position}
              position={slot.position}
              badge={badge}
              name={name}
              armed={armed}
              onPlace={onPlace}
            />
          );
        })}
      </ol>
    </section>
  );
}
