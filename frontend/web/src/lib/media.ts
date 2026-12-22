import media from "@/generated/media.json";

type ImageInfo = { width: number; height: number; widths: number[] };
/** pace: how far the camera goes from each frame to the next (count - 1 values) */
type FrameInfo = { count: number; width: number; height: number; pace?: number[] };
type ClipInfo = { width: number; height: number };

const images = media.images as Record<string, ImageInfo>;
const frames = media.frames as Record<string, FrameInfo>;
const clips = media.clips as Record<string, ClipInfo>;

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

export function frameInfo(name: string): FrameInfo {
  const info = frames[name];
  if (!info) throw new Error(`Unknown frame set "${name}".`);
  return info;
}

export function frameUrls(name: string): string[] {
  const { count } = frameInfo(name);
  return Array.from({ length: count }, (_, i) => mediaUrl(`${name}/${String(i).padStart(3, "0")}.webp`));
}

/** the camera's moves between a film's frames, for the reel */
export function movesUrl(name: string): string {
  return mediaUrl(`${name}/moves.json`);
}

/** a room's depth: white where things are near the camera */
export function depthUrl(name: string): string {
  return mediaUrl(`${name}-depth.webp`);
}

export function clipInfo(name: string): ClipInfo {
  const info = clips[name];
  if (!info) throw new Error(`Unknown clip "${name}".`);
  return info;
}
