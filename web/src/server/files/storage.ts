// File storage (Cloudinary). Files such as profile photos are not kept in the database:
// they are sent to Cloudinary, and the database keeps only the web address.
// The three settings come from web/.env: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.
import { createHash } from "node:crypto";

export type StoredFile = { url: string; storeId: string };

function settings() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  return cloud && key && secret ? { cloud, key, secret } : null;
}

/** Is the file storage set up? (false until the three settings are in .env) */
export const storageReady = () => settings() !== null;

/**
 * Cloudinary accepts a request only with a "signature": the settings sorted by name,
 * joined as name=value&name=value, followed by the secret, then scrambled (SHA-1).
 * This proves the request comes from us without ever sending the secret itself.
 */
export function signature(params: Record<string, string>, secret: string): string {
  const joined = Object.keys(params).sort().map((name) => `${name}=${params[name]}`).join("&");
  return createHash("sha1").update(joined + secret).digest("hex");
}

async function send(action: "upload" | "destroy", params: Record<string, string>, file?: Blob) {
  const s = settings();
  if (!s) throw new Error("File storage is not set up.");
  const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const form = new FormData();
  for (const [name, value] of Object.entries(signed)) form.append(name, value);
  form.append("api_key", s.key);
  form.append("signature", signature(signed, s.secret));
  if (file) form.append("file", file);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${s.cloud}/image/${action}`, { method: "POST", body: form });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message ?? `File storage answered ${response.status}.`);
  return data;
}

/** Send a picture to the storage, into a folder. Gives back its web address and its storage name. */
export async function storeImage(file: Blob, folder: string): Promise<StoredFile> {
  const data = await send("upload", { folder }, file);
  return { url: String(data.secure_url), storeId: String(data.public_id) };
}

/** Remove a picture from the storage. Never throws: a failed clean-up must not break the request. */
export async function removeImage(storeId: string): Promise<void> {
  try { await send("destroy", { public_id: storeId }); } catch { /* the old file stays; nothing depends on it */ }
}

/** The address of a square, face-centred, small version of a stored picture (made by Cloudinary on the fly). */
export function avatarUrl(url: string | null): string | null {
  if (!url) return null;
  return url.replace("/image/upload/", "/image/upload/c_fill,g_face,w_400,h_400,q_auto,f_auto/");
}

/** The address of a wide card-sized version of a stored picture (made by Cloudinary on the fly). */
export function cardUrl(url: string | null): string | null {
  if (!url) return null;
  return url.replace("/image/upload/", "/image/upload/c_fill,g_auto,w_800,h_450,q_auto,f_auto/");
}
