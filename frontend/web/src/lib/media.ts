import media from "@/generated/media.json";

type ImageInfo = { width: number; height: number; widths: number[] };

const images = media.images as Record<string, ImageInfo>;

export const MEDIA_BASE = process.env.NEXT_PUBLIC_CDN_BASE_URL ?? "";

export function mediaUrl(file: string): string {
  return `${MEDIA_BASE}/media/${file}`;
}

export function imageInfo(name: string): ImageInfo {
  const info = images[name];
  if (!info) throw new Error(`Unknown image "${name}". Add it to media/manifest.json and run npm run media.`);
  return info;
}

export function srcSet(name: string, format: "avif" | "webp"): string {
  return imageInfo(name)
    .widths.map((w) => `${mediaUrl(`${name}-${w}.${format}`)} ${w}w`)
    .join(", ");
}

export function fallbackSrc(name: string): string {
  const { widths } = imageInfo(name);
  const mid = widths.find((w) => w >= 1024) ?? widths[widths.length - 1];
  return mediaUrl(`${name}-${mid}.webp`);
}

/** a picture's depth: light where things are near the camera (media/tools/depth.py) */
export function depthUrl(name: string): string {
  return mediaUrl(`${name}-depth.webp`);
}
