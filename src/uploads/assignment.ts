import type { ProjectFile } from "../api/types";
import { MAX_SLOT_POSITION } from "../projects/slots";
import { isBusy, type StagedFile } from "./staged";

/** Slots (1 and up) that already hold an uploaded image. */
export function existingPositions(files: readonly ProjectFile[]): Set<number> {
  const taken = new Set<number>();
  for (const file of files) {
    if (file.position > 0) taken.add(file.position);
  }
  return taken;
}

/** Preview (0) always works; a numbered slot must be in range and not hold an image yet. */
export function isPlaceable(
  position: number,
  files: readonly ProjectFile[],
): boolean {
  if (position === 0) return true;
  return (
    Number.isInteger(position) &&
    position >= 1 &&
    position <= MAX_SLOT_POSITION &&
    !existingPositions(files).has(position)
  );
}

/**
 * "Fill free slots": gives each unassigned image the next free slot, in tray
 * order. Gaps in earlier slides get filled first. Returns the plan; it
 * doesn't change anything itself.
 */
export function planFreeSlotAssignments(
  items: readonly StagedFile[],
  files: readonly ProjectFile[],
): { id: string; position: number }[] {
  const taken = existingPositions(files);
  for (const item of items) {
    if (item.position !== null && item.position > 0) taken.add(item.position);
  }

  const plan: { id: string; position: number }[] = [];
  let candidate = 1;
  for (const item of items) {
    if (item.position !== null || isBusy(item)) continue;
    while (candidate <= MAX_SLOT_POSITION && taken.has(candidate))
      candidate += 1;
    if (candidate > MAX_SLOT_POSITION) break;
    plan.push({ id: item.id, position: candidate });
    taken.add(candidate);
  }
  return plan;
}
