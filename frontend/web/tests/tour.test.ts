import { test } from "node:test";
import assert from "node:assert/strict";
import { DAYNIGHT, LIMITS, TOUR, dayNightAt, dayNightHour, planTour, tourState, type ShotView, type TourShot } from "../src/lib/motion/timeline.ts";
import { readFileSync } from "node:fs";
import { CHAPTERS, VILLA_SHOTS } from "../src/config/villa.ts";

const STEP = 0.001;
const media = JSON.parse(readFileSync(new URL("../src/generated/media.json", import.meta.url), "utf8"));
// as the site builds them: each film with its pace from the media table
const shots: TourShot[] = VILLA_SHOTS.map((s) => (s.film.kind === "film" ? { ...s.film, pace: media.frames[s.media]?.pace } : s.film));
const plan = planTour(shots);
const last = shots.length - 1;

function peak(f: (x: number) => number, end: number, from = 0): number {
  let p = 0;
  for (let x = from; x + STEP <= end; x += STEP) p = Math.max(p, Math.abs(f(x + STEP) - f(x)) / STEP);
  return p;
}

/** the shot with this index as it is shown at x */
function seen(i: number, x: number): ShotView {
  const s = tourState(x, shots, plan);
  const v = s.a.index === i ? s.a : s.b;
  assert.equal(v?.index, i, `shot ${i} is on screen at ${x.toFixed(2)}`);
  return v!;
}
/** the time a shot is on screen, a hair inside its ends */
const span = (i: number): [number, number] => [plan.from[i] + STEP, plan.to[i] - 2 * STEP];

test("the tour's films play slowly", () => {
  shots.forEach((shot, i) => {
    if (shot.kind !== "film") return;
    const [from, to] = span(i);
    const p = peak((x) => seen(i, x).frame, to, from);
    assert.ok(p <= LIMITS.framesPerScreen, `${VILLA_SHOTS[i].media}: ${p.toFixed(1)} frames/screen`);
  });
});

test("rooms push in slowly", () => {
  shots.forEach((shot, i) => {
    if (shot.kind === "film") return;
    const [from, to] = span(i);
    const p = peak((x) => seen(i, x).push, to, from) + peak((x) => seen(i, x).zoom, to, from);
    assert.ok(p <= LIMITS.scalePerScreen, `${VILLA_SHOTS[i].media}: ${p.toFixed(3)}/screen`);
  });
});

test("hand-overs are unhurried, and never more than two shots meet", () => {
  for (let i = 0; i < last; i++) {
    const over = plan.to[i] - plan.from[i + 1];
    assert.ok(over > 0 && 1 / over <= LIMITS.revealPerScreen + 1e-6, `hand-over ${i}: ${(1 / over).toFixed(2)}/screen`);
    if (i + 2 <= last) assert.ok(plan.from[i + 2] >= plan.to[i], `shots ${i} to ${i + 2} overlap`);
  }
});

test("the camera never stops: every shot moves for as long as it is seen, also while the next appears", () => {
  shots.forEach((shot, i) => {
    const [from, to] = span(i);
    for (let x = from; x + 0.05 < to; x += 0.05) {
      const a = seen(i, x);
      const b = seen(i, x + 0.05);
      const moved = shot.kind === "film" ? b.frame - a.frame : b.push - a.push + (b.zoom - a.zoom);
      assert.ok(moved > 0, `${VILLA_SHOTS[i].media} stands still at ${x.toFixed(2)}`);
    }
  });
});

test("the tour starts on the first frame, ends on the last one, and tells every chapter in order", () => {
  const start = tourState(0, shots, plan);
  assert.equal(start.a.frame, 0);
  assert.equal(start.chapter, 0);
  assert.equal(start.cover, 1);
  const end = tourState(plan.screens, shots, plan);
  const film = shots[last];
  assert.ok(film.kind === "film" && end.a.frame === film.frames - 1);
  assert.equal(end.b, null);
  assert.equal(end.chapter, CHAPTERS.length - 1);
  assert.ok(end.words);
  plan.chapters.forEach(([a, b], i) => {
    assert.ok(b - a > 0.8, `chapter ${i} has time to be read`);
    if (i > 0) assert.ok(a > plan.chapters[i - 1][1], `chapter ${i} waits for the one before`);
  });
});

test("the live pool shows only between its hand-overs, and the canvas gives way slowly", () => {
  const i = shots.findIndex((s) => s.kind === "live");
  const cover = (x: number) => tourState(x, shots, plan).cover;
  assert.equal(cover(plan.to[i - 1]), 1);
  assert.equal(cover(plan.from[i + 1]), 1);
  assert.equal(cover((plan.to[i - 1] + plan.from[i + 1]) / 2), 0);
  assert.ok(peak(cover, plan.screens) <= LIMITS.revealPerScreen);
  assert.ok(1 / TOUR.liveFade <= LIMITS.revealPerScreen);
});

test("morning turns to night slowly, and each stop lands on its own picture", () => {
  // one whole picture change (morning to sunset) per screen at most
  assert.ok(peak((x) => dayNightHour(x), DAYNIGHT.screens) <= LIMITS.revealPerScreen);
  assert.equal(dayNightHour(0), 0);
  assert.equal(dayNightHour(DAYNIGHT.screens), 2);
  for (const h of [0, 1, 2]) assert.ok(Math.abs(dayNightHour(dayNightAt(h)) - h) < 1e-9);
  assert.ok(DAYNIGHT.hours.to < DAYNIGHT.screens, "night holds before the pin lets go");
});
