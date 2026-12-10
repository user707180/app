/** Every slot has the same shape, so the page doesn't jump while images load. */
export const SLOT_ASPECT = "aspect-[4/3]";

/** 12 divides evenly by 3, 4 and 6, so every slide ends on a full row at any width. */
export const SLOT_GRID =
  "grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6";
