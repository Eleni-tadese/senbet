// What a profile photo must be. No storage code here, so the rules can be tested on their own.
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
// 4 MB: the online host refuses any request larger than about 4.5 MB, so the limit stays safely under it
export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;

/** The problem with a photo file, or null when it is fine. */
export function photoProblem(file: { type: string; size: number }): string | null {
  if (!PHOTO_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP picture.";
  if (file.size === 0) return "The picture file is empty.";
  if (file.size > PHOTO_MAX_BYTES) return "The picture is too large. Choose one smaller than 4 MB.";
  return null;
}
