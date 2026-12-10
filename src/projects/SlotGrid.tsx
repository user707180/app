import { useMemo, useState } from "react";
import type { ProjectFile } from "../api/types";
import { Button } from "../components/Button";
import { Lightbox } from "./Lightbox";
import { SlotTile } from "./SlotTile";
import { SLOT_GRID } from "./slotStyles";
import {
  buildSlotLayout,
  flattenLayout,
  MAX_SLIDES,
  SLOTS_PER_SLIDE,
  type Slide,
} from "./slots";

type OpenHandler = (file: ProjectFile) => void;

export function SlotGrid({ files }: { files: ProjectFile[] }) {
  // How many slides the user asked to see. It can only extend the grid; the
  // layout still shows every slide that holds images.
  const [minSlides, setMinSlides] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);

  const layout = useMemo(
    () => buildSlotLayout(files, minSlides),
    [files, minSlides],
  );
  const images = useMemo(() => flattenLayout(layout), [layout]);
  const openIndex =
    openId === null ? -1 : images.findIndex((file) => file.id === openId);

  const open: OpenHandler = (file) => setOpenId(file.id);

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

      <PreviewSection files={layout.preview} onOpen={open} />

      {layout.slides.map((slide) => (
        <SlideSection key={slide.number} slide={slide} onOpen={open} />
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
                badge={String(file.position)}
                name={`Position ${file.position}`}
                files={[file]}
                onOpen={open}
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
        />
      )}
    </div>
  );
}

function PreviewSection({
  files,
  onOpen,
}: {
  files: ProjectFile[];
  onOpen: OpenHandler;
}) {
  return (
    <section aria-labelledby="preview-heading">
      <h2 id="preview-heading" className="mb-3 text-sm font-semibold">
        Preview{" "}
        <span className="font-normal text-neutral-500 dark:text-neutral-400">
          · not part of the slides
        </span>
      </h2>
      <ul className={SLOT_GRID}>
        {files.length === 0 ? (
          <SlotTile badge="Preview" name="Preview" files={[]} onOpen={onOpen} />
        ) : (
          files.map((file) => (
            <SlotTile
              key={file.id}
              badge="Preview"
              name="Preview"
              files={[file]}
              onOpen={onOpen}
            />
          ))
        )}
      </ul>
    </section>
  );
}

function SlideSection({
  slide,
  onOpen,
}: {
  slide: Slide;
  onOpen: OpenHandler;
}) {
  const filled = slide.slots.filter((slot) => slot.files.length > 0).length;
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
        </p>
      </div>
      <ol className={SLOT_GRID}>
        {slide.slots.map((slot) => (
          <SlotTile
            key={slot.position}
            badge={String(slot.position)}
            name={`Slot ${slot.position}`}
            files={slot.files}
            onOpen={onOpen}
          />
        ))}
      </ol>
    </section>
  );
}
