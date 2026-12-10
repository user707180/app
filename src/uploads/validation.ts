import { formatFileSize } from "../projects/utils";

/** The API's limit. If it turns out to be 5000 KB rather than 5 MiB, the API's own message is shown for those few files. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const ACCEPT_ATTRIBUTE =
  ".jpg,.jpeg,.png,.gif,.webp,image/jpeg,image/png,image/gif,image/webp";

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "gif", "webp"]);
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

export interface FileLike {
  name: string;
  size: number;
  type: string;
}

/** Returns why a file can't be uploaded, or null if it's fine. */
export function validateFile(file: FileLike): string | null {
  const dot = file.name.lastIndexOf(".");
  const extension = dot === -1 ? "" : file.name.slice(dot + 1).toLowerCase();
  // An empty `type` happens on some systems for valid files, so only a
  // non-empty wrong type is rejected.
  if (
    !ALLOWED_EXTENSIONS.has(extension) ||
    (file.type !== "" && !ALLOWED_TYPES.has(file.type))
  ) {
    return "Only JPG, PNG, GIF and WebP images are allowed.";
  }
  if (file.size === 0) return "The file is empty.";
  if (file.size > MAX_FILE_BYTES) {
    return `Larger than 5 MB (${formatFileSize(file.size)}).`;
  }
  return null;
}
