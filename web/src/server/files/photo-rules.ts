// What a profile photo must be. No storage code here, so the rules can be tested on their own.
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/** The problem with a photo file, or null when it is fine. */
export function photoProblem(file: { type: string; size: number }): string | null {
  if (!PHOTO_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP picture.";
  if (file.size === 0) return "The picture file is empty.";
  if (file.size > PHOTO_MAX_BYTES) return "The picture is too large. Choose one smaller than 5 MB.";
  return null;
}
