import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

export async function saveUploadedImage(buffer: Buffer, extension: string) {
  const dir = path.join(UPLOAD_ROOT, "original");
  await mkdir(dir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
  await writeFile(path.join(dir, filename), buffer);
  return `/uploads/original/${filename}`;
}

export async function saveAnnotatedImage(buffer: Buffer) {
  const dir = path.join(UPLOAD_ROOT, "annotated");
  await mkdir(dir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomUUID()}.jpg`;
  await writeFile(path.join(dir, filename), buffer);
  return `/uploads/annotated/${filename}`;
}

export function extensionFromMime(mime: string | null | undefined) {
  if (!mime) return "jpg";
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}
