import { MAX_SLOT_POSITION } from "../projects/slots";

export const PREVIEW_DROP_ID = "preview";

export function dropIdForPosition(position: number): string {
  return position === 0 ? PREVIEW_DROP_ID : `slot-${position}`;
}

/** The slot position a drop target stands for, or null if it isn't one of ours. */
export function positionFromDropId(id: string): number | null {
  if (id === PREVIEW_DROP_ID) return 0;
  const match = /^slot-(\d+)$/.exec(id);
  if (!match) return null;
  const position = Number(match[1]);
  return position >= 1 && position <= MAX_SLOT_POSITION ? position : null;
}
