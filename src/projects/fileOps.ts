import type { ProjectFile } from "../api/types";
import { sortFiles } from "./queries";
import { MAX_SLOT_POSITION } from "./slots";

export interface PositionChange {
  id: number;
  position: number;
}

export type MovePlan =
  | { kind: "move"; changes: PositionChange[] }
  | { kind: "swap"; changes: PositionChange[]; occupant: ProjectFile };

/**
 * What should happen when `fileId` is dropped on `target`?
 *  - an empty slot (or the preview): just move
 *  - a slot with an image: the two swap places
 *  - nowhere new, or an impossible position: null (do nothing)
 */
export function planMove(
  files: readonly ProjectFile[],
  fileId: number,
  target: number,
): MovePlan | null {
  const file = files.find((candidate) => candidate.id === fileId);
  if (!file) return null;
  if (!Number.isInteger(target) || target < 0 || target > MAX_SLOT_POSITION)
    return null;
  if (file.position === target) return null;

  // The preview can hold several images, so it never swaps.
  if (target === 0)
    return { kind: "move", changes: [{ id: file.id, position: 0 }] };

  const occupant = files.find(
    (other) => other.id !== file.id && other.position === target,
  );
  if (!occupant)
    return { kind: "move", changes: [{ id: file.id, position: target }] };

  return {
    kind: "swap",
    occupant,
    changes: [
      { id: file.id, position: target },
      { id: occupant.id, position: file.position },
    ],
  };
}

/** Applies moves to a file list, in the API's order. Used for the instant, optimistic update. */
export function applyPositionChanges(
  files: readonly ProjectFile[],
  changes: readonly PositionChange[],
): ProjectFile[] {
  const newPositions = new Map(
    changes.map((change) => [change.id, change.position]),
  );
  return sortFiles(
    files.map((file) => {
      const position = newPositions.get(file.id);
      return position === undefined ? file : { ...file, position };
    }),
  );
}
