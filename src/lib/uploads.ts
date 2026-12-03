// Donation photos on disk (server only).
// - Files live in uploads/donations/ at the project root, OUTSIDE public/, so they are only
//   reachable through GET /api/uploads/[file] (works the same with next dev and next start).
// - Each file gets a random name; the database stores only that name (Donation.imageFile).
// - The real type is read from the file's first bytes ("magic numbers"), never trusted from
//   the extension or the browser: a .txt renamed to .jpg is rejected.
// - Every photo is re-saved with sharp BEFORE it touches the disk: it is turned the right way up
//   (phones store "rotate me" in EXIF), then saved WITHOUT any metadata. That removes the GPS
//   location, camera/phone model, date taken, XMP and IPTC. A file that only looks like an image
//   but can't really be decoded is rejected too.
import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ApiError } from "@/lib/api";
import { MAX_PHOTO_BYTES, MAX_PHOTO_MB, type PhotoType, detectPhotoType } from "@/lib/photo-type";

/** Where photos are stored. Override with UPLOAD_DIR (e.g. a mounted disk). */
const PHOTO_DIR = path.join(process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads"), "donations");

/** Our file names: 32 random hex characters + a known extension. Nothing else is ever served. */
const NAME = /^[0-9a-f]{32}\.(jpg|png|webp)$/;
/** True if `name` is one of our photo file names. */
const isPhotoName = (name: string) => NAME.test(name);

/** File extension -> the type sent to the browser. */
const MIME: Record<PhotoType["ext"], PhotoType["mime"]> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/**
 * Read the "photo" file of a multipart form, check it, and save it under a new random name.
 * Throws a 400 ApiError (field "photo") with a translatable code if it's missing, too big or not an image.
 */
export async function savePhotoFrom(value: FormDataEntryValue | null): Promise<string> {
  if (!value || typeof value === "string" || value.size === 0) {
    throw new ApiError(400, "photoRequired", undefined, { photo: "photoRequired" });
  }
  if (value.size > MAX_PHOTO_BYTES) {
    throw new ApiError(413, "photoTooBig", { mb: MAX_PHOTO_MB }, { photo: "photoTooBig" });
  }
  const bytes = new Uint8Array(await value.arrayBuffer());
  const type = detectPhotoType(bytes);
  if (!type) throw new ApiError(400, "photoType", undefined, { photo: "photoType" });

  const clean = await withoutMetadata(bytes, type);

  const name = `${randomBytes(16).toString("hex")}.${type.ext}`;
  await mkdir(PHOTO_DIR, { recursive: true });
  await writeFile(path.join(PHOTO_DIR, name), clean, { flag: "wx" }); // wx: never overwrite
  return name;
}

/** Longest side (in pixels) a stored photo may have. */
const MAX_SIDE = 1600;

/**
 * Re-save the image in the same format with no metadata at all (sharp drops EXIF, GPS, XMP,
 * IPTC and ICC unless asked to keep them). rotate() first applies the EXIF orientation to the
 * pixels, so the photo still shows the right way up after the orientation tag is gone.
 * A phone photo (4000px, several MB) is also scaled down to at most MAX_SIDE pixels on its long
 * side: nothing on the site shows it larger, and it keeps pages fast. Smaller photos stay as they are.
 */
async function withoutMetadata(bytes: Uint8Array, type: PhotoType): Promise<Buffer> {
  try {
    const image = sharp(bytes, { failOn: "error" })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true });
    const out =
      type.ext === "jpg"
        ? image.jpeg({ quality: 88, mozjpeg: true })
        : type.ext === "png"
          ? image.png({ compressionLevel: 9 })
          : image.webp({ quality: 88 });
    return await out.toBuffer();
  } catch {
    // Starts like an image but isn't one (broken or fake): treat it as the wrong type.
    throw new ApiError(400, "photoType", undefined, { photo: "photoType" });
  }
}

/**
 * Before parsing a multipart body: refuse clearly oversized requests early,
 * so a huge upload isn't read into memory. (The exact 5 MB check happens on the file itself.)
 */
function assertUploadSize(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_PHOTO_BYTES + 512 * 1024) {
    throw new ApiError(413, "photoTooBig", { mb: MAX_PHOTO_MB }, { photo: "photoTooBig" });
  }
}

/** Parse a multipart/form-data body, or a clear 400. */
export async function readForm(request: Request): Promise<FormData> {
  assertUploadSize(request);
  try {
    return await request.formData();
  } catch {
    throw new ApiError(400, "uploadInvalid");
  }
}

/** The file's bytes and type, or null if there is no such photo. */
export async function readPhoto(name: string): Promise<{ bytes: Buffer; mime: string } | null> {
  if (!isPhotoName(name)) return null;
  try {
    const bytes = await readFile(path.join(PHOTO_DIR, name));
    return { bytes, mime: MIME[name.split(".").pop() as PhotoType["ext"]] };
  } catch {
    return null;
  }
}

/** Delete a stored photo. Missing files are ignored; other problems are logged, never thrown. */
export async function deletePhoto(name: string | null | undefined) {
  if (!name || !isPhotoName(name)) return;
  try {
    await unlink(path.join(PHOTO_DIR, name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error("Could not delete photo", name, error);
  }
}
