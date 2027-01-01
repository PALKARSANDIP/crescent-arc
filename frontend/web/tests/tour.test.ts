import { test } from "node:test";
import assert from "node:assert/strict";
import { DAYNIGHT, LIMITS, TOUR, dayNightAt, dayNightHour, passAt, planTour, tourState, type ShotView } from "../src/lib/motion/timeline.ts";
import { CHAPTERS, VILLA_SHOTS } from "../src/config/villa.ts";

const STEP = 0.001;
const shots = VILLA_SHOTS.map((s) => s.camera);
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

test("the camera walks in slowly", () => {
  shots.forEach((_, i) => {
    const [from, to] = span(i);
    const p = peak((x) => seen(i, x).push, to, from) + peak((x) => seen(i, x).zoom, to, from);
    assert.ok(p <= LIMITS.scalePerScreen, `${VILLA_SHOTS[i].media}: ${p.toFixed(3)}/screen`);
  });
});

test("the camera slides sideways slowly, and has room to do so", () => {
  shots.forEach((shot, i) => {
    const [from, to] = span(i);
    const p = peak((x) => seen(i, x).pan, to, from);
    assert.ok(p <= LIMITS.slidePerScreen, `${VILLA_SHOTS[i].media}: ${p.toFixed(4)} widths/screen`);
    // the picture is enlarged enough that the farthest slide never shows its edge
    if (shot.orbit) assert.ok(((shot.zoom ?? 1) - 1) / 2 >= Math.abs(shot.orbit) * 0.6 * 0.5, `${VILLA_SHOTS[i].media} needs more zoom`);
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
  shots.forEach((_, i) => {
    const [from, to] = span(i);
    for (let x = from; x + 0.05 < to; x += 0.05) {
      const a = seen(i, x);
      const b = seen(i, x + 0.05);
      const moved = b.push - a.push;
      assert.ok(moved > 0, `${VILLA_SHOTS[i].media} stands still at ${x.toFixed(2)}`);
    }
  });
});

test("the tour starts outside, ends at the pool, and tells every chapter in order", () => {
  const start = tourState(0, shots, plan);
  assert.equal(start.a.index, 0);
  assert.equal(start.a.push, 0);
  assert.equal(start.chapter, 0);
  const end = tourState(plan.screens, shots, plan);
  assert.equal(end.a.index, last);
  assert.equal(end.b, null);
  assert.equal(end.chapter, CHAPTERS.length - 1);
  assert.ok(end.words);
  plan.chapters.forEach(([a, b], i) => {
    assert.ok(b - a > 0.8, `chapter ${i} has time to be read`);
    if (i > 0) assert.ok(a > plan.chapters[i - 1][1], `chapter ${i} waits for the one before`);
  });
});

test("morning turns to night slowly, and each stop lands on its own picture", () => {
  // one whole picture change (morning to sunset) per screen at most
  assert.ok(peak((x) => dayNightHour(x), DAYNIGHT.screens) <= LIMITS.revealPerScreen);
  assert.equal(dayNightHour(0), 0);
  assert.equal(dayNightHour(DAYNIGHT.screens), 2);
  for (const h of [0, 1, 2]) assert.ok(Math.abs(dayNightHour(dayNightAt(h)) - h) < 1e-9);
  assert.ok(DAYNIGHT.hours.to < DAYNIGHT.screens, "night holds before the pin lets go");
});

test("the arrival walks up to the open door and through it", () => {
  const at = (media: string) => VILLA_SHOTS.findIndex((s) => s.media === media);
  const [approach, threshold, foyer] = [at("villa-approach"), at("villa-threshold"), at("villa-foyer")];
  assert.ok(approach > 0 && threshold === approach + 1 && foyer === threshold + 1, "drive, door, foyer, in that order");
  assert.equal(VILLA_SHOTS[threshold].into, "closer", "the door comes nearer, in register");
  assert.equal(VILLA_SHOTS[foyer].into, "portal", "the camera goes in through the door");
  // the camera heads into the open door
  const { vp, pass } = VILLA_SHOTS[threshold];
  const door = pass!.door!;
  assert.ok(door[0] < vp[0] && vp[0] < door[2] && door[1] < vp[1] && vp[1] < door[3], "the threshold heads into the doorway");
});

test("passing into the next picture is unhurried, and the room beyond never outgrows the door", () => {
  VILLA_SHOTS.forEach((shot, i) => {
    if (shot.into !== "closer" && shot.into !== "portal") return;
    const pass = VILLA_SHOTS[i - 1].pass;
    assert.ok(pass, `${VILLA_SHOTS[i - 1].media} says how the camera passes on`);
    const over = shot.camera.over ?? TOUR.over;
    let peakNear = 0;
    let peakFar = 0;
    for (let t = 0; t + STEP <= 1; t += STEP) {
      const [a, b] = [passAt(t, pass), passAt(t + STEP, pass)];
      peakNear = Math.max(peakNear, Math.log(b.near / a.near) / (STEP * over));
      peakFar = Math.max(peakFar, Math.log(b.far / a.far) / (STEP * over));
    }
    assert.ok(peakNear <= LIMITS.passPerScreen + 1e-9, `${shot.media}: ${peakNear.toFixed(3)}/screen`);
    assert.ok(peakFar <= peakNear + 1e-9, `${shot.media}: the room grows faster than the door`);
    const start = passAt(0, pass);
    const end = passAt(1, pass);
    assert.ok(Math.abs(start.far - pass.inside) < 1e-9 && Math.abs(end.far - 1) < 1e-9 && Math.abs(end.shift - 1) < 1e-9, `${shot.media} ends at its own size and place`);
  });
});
