import { describePosition } from "../projects/slots";

/** "queued" = waiting for a free upload connection. */
export type UploadStatus = "staged" | "queued" | "uploading" | "error";

/** An image chosen by the user but not (yet) on the server. */
export interface StagedFile {
  id: string;
  file: File;
  /** Local preview (an object URL), revoked when the item goes away. */
  previewUrl: string;
  /** null = no slot yet, 0 = preview, n = slot n. */
  position: number | null;
  status: UploadStatus;
  progress: number;
  error: string | null;
}

export interface RejectedFile {
  name: string;
  reason: string;
}

/** Busy items are locked: they can't be moved, removed or cleared. */
export function isBusy(item: StagedFile): boolean {
  return item.status === "queued" || item.status === "uploading";
}

export function describeStagedPosition(position: number | null): string {
  return position === null ? "No slot yet" : describePosition(position);
}
