// Copies the chosen originals from media/raw to media/approved, then writes the
// site's optimised copies to public/media and a size table to src/generated/media.json.
// Usage: npm run media                        (needs ffmpeg on PATH for the videos)
//        npm run media -- villa-flight,villa-pool   only these, the rest is kept
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { motion, pyramid, travel } from "./align.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const web = resolve(here, "..");
const repo = resolve(web, "../..");
const raw = join(repo, "media/raw");
const approved = join(repo, "media/approved");
const out = join(web, "public/media");
const manifest = JSON.parse(readFileSync(join(repo, "media/manifest.json"), "utf8"));

const WIDTHS = [640, 1024, 1600, 2400, 3200];
const generated = join(web, "src/generated");
const only = process.argv[2]?.split(",");
const table = { images: {}, frames: {}, clips: {} };
// a source is a file as it arrived (media/raw), or one made from those by media/tools (media/derived)
const source = (path) => (path.startsWith("derived/") ? join(repo, "media", path) : join(raw, path));

if (!only) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
mkdirSync(approved, { recursive: true });

function ffmpeg(args) {
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args], { stdio: "inherit" });
}

function ratio(aspect) {
  const [w, h] = aspect.split(":").map(Number);
  return w / h;
}

async function image(entry) {
  const src = source(entry.source);
  if (!existsSync(src)) throw new Error(`Missing ${entry.source}`);
  const ext = src.toLowerCase().endsWith(".png") ? ".png" : ".jpg";
  const copy = join(approved, entry.name + ext);
  copyFileSync(src, copy);

  let base = sharp(copy).rotate();
  const meta = await base.metadata();
  let width = meta.width;
  let height = meta.height;
  if (entry.aspect) {
    const r = ratio(entry.aspect);
    if (width / height > r) {
      const w = Math.round(height * r);
      base = base.extract({ left: Math.round((width - w) / 2), top: 0, width: w, height });
      width = w;
    } else {
      const h = Math.round(width / r);
      base = base.extract({ left: 0, top: Math.round((height - h) / 2), width, height: h });
      height = h;
    }
  }
  // crop: [left, top, width, height] as shares of the picture
  if (entry.crop) {
    const [l, t, w, h] = entry.crop;
    base = sharp(await base.toBuffer()).extract({ left: Math.round(l * width), top: Math.round(t * height), width: Math.round(w * width), height: Math.round(h * height) });
    width = Math.round(w * width);
    height = Math.round(h * height);
  }
  const buffer = await base.toBuffer();
  // depth: a grey picture of the room, white where things are near (made by media/tools/depth.py)
  if (entry.depth) {
    let depth = sharp(source(entry.depth));
    if (entry.crop) {
      const d = await depth.metadata();
      const [l, t, w, h] = entry.crop;
      depth = depth.extract({ left: Math.round(l * d.width), top: Math.round(t * d.height), width: Math.round(w * d.width), height: Math.round(h * d.height) });
    }
    // lossless: a little noise in the depth would make straight edges waver as the camera walks in
    await depth.webp({ lossless: true }).toFile(join(out, `${entry.name}-depth.webp`));
  }
  const widths = WIDTHS.filter((w) => w < width).concat(width);
  for (const w of widths) {
    const resized = sharp(buffer).resize({ width: w });
    await resized.clone().avif({ quality: 52, effort: 5 }).toFile(join(out, `${entry.name}-${w}.avif`));
    await resized.clone().webp({ quality: 76 }).toFile(join(out, `${entry.name}-${w}.webp`));
  }
  table.images[entry.name] = { width, height, widths };
}

async function frames(entry) {
  const src = source(entry.source);
  copyFileSync(src, join(approved, entry.name + ".mp4"));
  const start = entry.start ?? 0;
  const end =
    entry.end ??
    Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]).toString().trim());
  const duration = end - start;
  const dir = join(out, entry.name);
  mkdirSync(dir, { recursive: true });
  const tmp = join(dir, "tmp");
  mkdirSync(tmp, { recursive: true });
  const fps = entry.frames / duration;
  // keep the frame count a whole divisor of the clip's own, so the motion has an even cadence
  const timing = `fps=${fps}`;
  // sharpen: a light unsharp mask on the luma, so frames read crisp when shown large
  const filters = [timing, entry.crop && `crop=${entry.crop}`, entry.sharpen && `unsharp=5:5:${entry.sharpen}:5:5:0`]
    .filter(Boolean)
    .join(",");
  ffmpeg(["-ss", String(start), "-to", String(end), "-i", src, "-vf", filters, "-frames:v", String(entry.frames), join(tmp, "%03d.png")]);
  // the poster is the frame the visitor sees before the film loads: the last by default, or the first
  const posterAt = entry.poster === "first" ? 1 : entry.frames;
  let size;
  const files = [];
  for (let i = 1; i <= entry.frames; i++) {
    const file = join(tmp, `${String(i).padStart(3, "0")}.png`);
    if (!existsSync(file)) break;
    files.push(file);
    const n = String(i - 1).padStart(3, "0");
    const img = sharp(file);
    size ??= await img.metadata();
    await img.clone().webp({ quality: entry.quality ?? 74 }).toFile(join(dir, `${n}.webp`));
    if (i === posterAt) {
      await img.clone().avif({ quality: 55 }).toFile(join(out, `${entry.name}-poster.avif`));
      await img.clone().webp({ quality: 78 }).toFile(join(out, `${entry.name}-poster.webp`));
    }
  }
  // moves: how the camera moves in each step, so the site can bend the two frames onto each other
  const levels = await Promise.all(files.map(pyramid));
  const moves = [];
  // pace: how far the camera goes in each step, so the tour can move it at an even speed
  const pace = [];
  for (let i = 0; i + 1 < levels.length; i++) {
    const { m } = motion(levels[i], levels[i + 1]);
    moves.push(...m.map((x) => Math.round(x * 1e4) / 1e4));
    pace.push(Math.round(travel(m) * 10) / 10);
  }
  writeFileSync(join(dir, "moves.json"), JSON.stringify(moves));
  rmSync(tmp, { recursive: true, force: true });
  table.frames[entry.name] = { count: entry.frames, width: size.width, height: size.height, pace };
}

async function clip(entry) {
  const src = source(entry.source);
  copyFileSync(src, join(approved, entry.name + ".mp4"));
  const cut = ["-ss", String(entry.start), "-to", String(entry.end), "-i", src, "-an"];
  const scale = `scale='min(${entry.width ?? 720},iw)':-2`;
  const encode = ["-c:v", "libx264", "-crf", String(entry.crf ?? 26), "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
  // loop: N blends the clip's last N seconds into its first N, so the loop has no visible jump
  const vf = entry.loop
    ? `split[a][b];[a]trim=${entry.loop},setpts=PTS-STARTPTS[body];[b]trim=0:${entry.loop},setpts=PTS-STARTPTS[head];[body][head]xfade=transition=fade:duration=${entry.loop}:offset=${entry.end - entry.start - 2 * entry.loop},${scale}`
    : scale;
  ffmpeg([...cut, "-filter_complex", vf, ...encode, join(out, `${entry.name}.mp4`)]);
  ffmpeg(["-ss", String(entry.start + 0.4), "-i", src, "-frames:v", "1", join(out, `${entry.name}-poster.png`)]);
  const poster = sharp(join(out, `${entry.name}-poster.png`));
  const meta = await poster.metadata();
  await poster.clone().webp({ quality: 78 }).toFile(join(out, `${entry.name}-poster.webp`));
  rmSync(join(out, `${entry.name}-poster.png`));
  table.clips[entry.name] = { width: meta.width, height: meta.height };
}

const chosen = (entry) => !only || only.includes(entry.name);
for (const entry of manifest.images.filter(chosen)) await image(entry);
for (const entry of manifest.videos.filter(chosen)) await (entry.kind === "frames" ? frames(entry) : clip(entry));

mkdirSync(generated, { recursive: true });
// a part run keeps the entries of what it did not touch, and drops what the manifest no longer has
if (only) {
  const before = JSON.parse(readFileSync(join(generated, "media.json"), "utf8"));
  const names = new Set([...manifest.images, ...manifest.videos].map((e) => e.name));
  for (const kind of ["images", "frames", "clips"])
    for (const [name, info] of Object.entries(before[kind])) if (names.has(name)) table[kind][name] ??= info;
}
writeFileSync(join(generated, "media.json"), JSON.stringify(table, null, 2) + "\n");
console.log(`media: ${Object.keys(table.images).length} images, ${Object.keys(table.frames).length} frame sets, ${Object.keys(table.clips).length} clips`);
