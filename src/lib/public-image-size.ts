import fs from "node:fs";
import path from "node:path";

export type ImageSize = { width: number; height: number };

const cache = new Map<string, ImageSize | null>();

function pngSize(buf: Buffer): ImageSize | null {
  if (buf.length < 24) return null;
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) {
    return null;
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function jpegSize(buf: Buffer): ImageSize | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) {
      i += 1;
      continue;
    }
    while (i < buf.length && buf[i] === 0xff) i += 1;
    if (i >= buf.length) break;
    const marker = buf[i];
    i += 1;
    if (marker === 0xd8 || marker === 0xd9) continue;
    if (marker === 0xda) break;
    if (i + 2 > buf.length) break;
    const seglen = buf.readUInt16BE(i);
    if (
      marker === 0xc0 ||
      marker === 0xc1 ||
      marker === 0xc2 ||
      marker === 0xc3 ||
      marker === 0xc5 ||
      marker === 0xc6 ||
      marker === 0xc7 ||
      marker === 0xc9 ||
      marker === 0xca ||
      marker === 0xcb ||
      marker === 0xcd ||
      marker === 0xce ||
      marker === 0xcf
    ) {
      if (i + 7 > buf.length) return null;
      return { height: buf.readUInt16BE(i + 3), width: buf.readUInt16BE(i + 5) };
    }
    i += seglen;
  }
  return null;
}

/** Pixel size of a file under `public/`, keyed by a site path such as `/blog/slug/cover.jpg`. */
export function publicImageSize(src: string | undefined): ImageSize | null {
  if (!src || !src.startsWith("/") || src.includes("..") || src.includes("\\")) {
    return null;
  }
  const cached = cache.get(src);
  if (cached !== undefined) return cached;

  const filePath = path.join(process.cwd(), "public", src);
  let size: ImageSize | null = null;
  try {
    const buf = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    size = ext === ".png" ? pngSize(buf) : jpegSize(buf);
    if (size && (size.width <= 0 || size.height <= 0)) size = null;
  } catch {
    size = null;
  }
  cache.set(src, size);
  return size;
}
