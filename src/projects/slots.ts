import type { ProjectFile } from "../api/types";

/** Slots per slide on the showcase site. Change it here and nowhere else. */
export const SLOTS_PER_SLIDE = 12;

/**
 * Rendering guard. The API allows positions up to 65535, which would mean
 * thousands of slides and a frozen page, so anything past this limit is
 * shown in a separate "beyond the grid" list instead.
 */
export const MAX_SLIDES = 200;
export const MAX_SLOT_POSITION = MAX_SLIDES * SLOTS_PER_SLIDE;

export interface Slot {
  position: number;
  /** Normally 0 or 1 file; more than 1 means a doubled slot. */
  files: ProjectFile[];
}

export interface Slide {
  number: number;
  firstPosition: number;
  lastPosition: number;
  slots: Slot[];
}

export interface SlotLayout {
  /** Position 0: shown outside the slides. */
  preview: ProjectFile[];
  slides: Slide[];
  /** Positions beyond MAX_SLOT_POSITION. */
  overflow: ProjectFile[];
  hasDuplicates: boolean;
}

/** Which slide a position lives on: 1-12 is slide 1, 13-24 is slide 2... */
export function slideCountForPosition(position: number): number {
  return position <= 0 ? 0 : Math.ceil(position / SLOTS_PER_SLIDE);
}

/**
 * Turns the API's flat file list into slides of slots.
 *
 * `minSlides` is how many slides the user asked to see (the "+" button). It
 * can only EXTEND the grid: slides that contain images are always shown, and
 * an empty project still shows one slide so there is somewhere to put images.
 *
 * Assumes `files` arrives sorted as the API sorts it (position, then id).
 */
export function buildSlotLayout(
  files: readonly ProjectFile[],
  minSlides = 0,
): SlotLayout {
  const preview: ProjectFile[] = [];
  const overflow: ProjectFile[] = [];
  const byPosition = new Map<number, ProjectFile[]>();
  let highestPosition = 0;

  for (const file of files) {
    if (file.position <= 0) {
      preview.push(file);
    } else if (file.position > MAX_SLOT_POSITION) {
      overflow.push(file);
    } else {
      const atPosition = byPosition.get(file.position) ?? [];
      atPosition.push(file);
      byPosition.set(file.position, atPosition);
      highestPosition = Math.max(highestPosition, file.position);
    }
  }

  const slideCount = Math.min(
    MAX_SLIDES,
    Math.max(1, slideCountForPosition(highestPosition), minSlides),
  );

  const slides: Slide[] = Array.from({ length: slideCount }, (_, index) => {
    const firstPosition = index * SLOTS_PER_SLIDE + 1;
    const slots: Slot[] = Array.from(
      { length: SLOTS_PER_SLIDE },
      (_, offset) => {
        const position = firstPosition + offset;
        return { position, files: byPosition.get(position) ?? [] };
      },
    );
    return {
      number: index + 1,
      firstPosition,
      lastPosition: firstPosition + SLOTS_PER_SLIDE - 1,
      slots,
    };
  });

  const hasDuplicates = [...byPosition.values()].some(
    (atPosition) => atPosition.length > 1,
  );

  return { preview, slides, overflow, hasDuplicates };
}

/** Every image in reading order (preview, then slots, then overflow), for the viewer. */
export function flattenLayout(layout: SlotLayout): ProjectFile[] {
  return [
    ...layout.preview,
    ...layout.slides.flatMap((slide) =>
      slide.slots.flatMap((slot) => slot.files),
    ),
    ...layout.overflow,
  ];
}

export function describePosition(position: number): string {
  return position <= 0 ? "Preview" : `Slot ${position}`;
}
