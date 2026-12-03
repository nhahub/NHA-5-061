// What a donation photo may be, and how to recognise the REAL type of a file from its first
// bytes ("magic numbers") instead of trusting its name. No file system here, so the browser
// form can use the same check to give quick feedback (the server always checks again).
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
/** The same limit in MB, for messages shown to people. */
export const MAX_PHOTO_MB = 5;
/** File types the photo picker offers (the <input accept="..."> value). */
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";

/** A photo type we accept: its file extension and its MIME type. */
export type PhotoType = { ext: "jpg" | "png" | "webp"; mime: "image/jpeg" | "image/png" | "image/webp" };

/** JPG, PNG or WEBP from the first 12 bytes, or null for anything else. */
export function detectPhotoType(bytes: Uint8Array): PhotoType | null {
  const starts = (sig: number[], offset = 0) => sig.every((b, i) => bytes[offset + i] === b);
  if (bytes.length >= 3 && starts([0xff, 0xd8, 0xff])) return { ext: "jpg", mime: "image/jpeg" };
  if (bytes.length >= 8 && starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { ext: "png", mime: "image/png" };
  // "RIFF" <4-byte size> "WEBP"
  if (bytes.length >= 12 && starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}
