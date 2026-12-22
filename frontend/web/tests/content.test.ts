import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { site } from "../src/config/site.ts";
import { CHAPTERS, VILLA, VILLA_SHOTS } from "../src/config/villa.ts";

const media = JSON.parse(readFileSync(new URL("../src/generated/media.json", import.meta.url), "utf8"));
const messages = JSON.parse(readFileSync(new URL("../src/i18n/messages/en.json", import.meta.url), "utf8"));

test("every image the site names exists in the media table", () => {
  const names = [
    site.opening.image,
    ...site.spaces.map((s) => s.image),
    ...Object.values(site.process),
    ...Object.values(site.workspaces),
    site.close.arch,
  ];
  for (const n of names) assert.ok(media.images[n], `missing image ${n}`);
});

test("every space has its room name, detail and alt text", () => {
  for (const s of site.spaces) {
    const m = messages.yard.spaces[s.id];
    assert.ok(m?.room && m?.detail && m?.alt, `messages missing for ${s.id}`);
  }
});

test("a space's stage agrees with its file name", () => {
  for (const s of site.spaces) assert.ok(s.image.endsWith(`-${s.stage}`), `${s.image} marked ${s.stage}`);
});

test("the concept site sends nothing", () => {
  if (site.concept) {
    assert.equal(site.contact.whatsapp, "");
    assert.equal(site.contact.email, "");
  }
});

test("every villa shot has its media, and every chapter its words", () => {
  for (const s of VILLA_SHOTS) {
    if (s.film.kind === "film") assert.equal(media.frames[s.media]?.count, s.film.frames, `frames for ${s.media}`);
    else assert.ok(media.images[s.media], `missing image ${s.media}`);
    if (s.still) assert.ok(media.images[s.still], `missing still ${s.still}`);
    assert.equal(s.chapters.length, s.film.chapters.length, `${s.media}: one moment for each chapter`);
    assert.ok(s.vp.every((v) => v > 0 && v < 1), `the way out of ${s.media} lies inside the picture`);
  }
  assert.equal(new Set(CHAPTERS).size, CHAPTERS.length);
  for (const id of CHAPTERS) {
    const m = messages.villa.shots[id];
    assert.ok(m?.lot && m?.room && m?.detail && m?.alt, `messages missing for ${id}`);
  }
  for (const n of Object.values(VILLA.dayNight)) assert.ok(media.images[n], `missing image ${n}`);
  assert.ok(media.clips[VILLA.pool.live] && media.images[VILLA.pool.still], "missing live pool");
});

test("every room of the tour has a depth map, and every film its camera moves", () => {
  const dir = new URL("../public/media/", import.meta.url);
  for (const s of VILLA_SHOTS) {
    if (s.film.kind === "film") {
      const moves = JSON.parse(readFileSync(new URL(`${s.media}/moves.json`, dir), "utf8"));
      assert.equal(moves.length, (s.film.frames - 1) * 6);
    } else assert.ok(existsSync(new URL(`${s.media}-depth.webp`, dir)), `depth of ${s.media}`);
  }
});

test("the villa is a concept: its pictures come from the renders folder", () => {
  const manifest = JSON.parse(readFileSync(new URL("../../../media/manifest.json", import.meta.url), "utf8"));
  const villa = [...manifest.images, ...manifest.videos].filter((e) => e.name.startsWith("villa-"));
  assert.ok(villa.length > 0);
  for (const e of villa) assert.ok(e.source.startsWith("images/renders/villa/") || e.source.startsWith("videos/renders/villa/") || e.source.startsWith("derived/villa/"), e.name);
});
