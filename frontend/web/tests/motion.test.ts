import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, OPENING, openingState } from "../src/lib/motion/timeline.ts";

const STEP = 0.001;

// The highest rate of change of one value, per screen of scrolling.
function peakRate(pick: (s: ReturnType<typeof openingState>) => number): number {
  let peak = 0;
  for (let x = 0; x + STEP <= OPENING.screens; x += STEP) {
    peak = Math.max(peak, Math.abs(pick(openingState(x + STEP)) - pick(openingState(x))) / STEP);
  }
  return peak;
}

test("the slab halves turn slowly", () => {
  assert.ok(peakRate((s) => s.hinge) <= LIMITS.degreesPerScreen, `hinge ${peakRate((s) => s.hinge).toFixed(1)} deg/screen`);
});

test("the window grows slowly", () => {
  assert.ok(peakRate((s) => s.windowScale) <= LIMITS.scalePerScreen);
});

test("the room behind the slab pushes in slowly", () => {
  assert.ok(peakRate((s) => s.push) <= LIMITS.scalePerScreen, `push ${peakRate((s) => s.push).toFixed(3)}/screen`);
});

test("the opening starts closed and ends open, with the room fully pushed in", () => {
  const start = openingState(0);
  const end = openingState(OPENING.screens);
  assert.equal(start.hinge, 0);
  assert.equal(start.push, 1);
  assert.equal(end.hinge, OPENING.hingeDegrees);
  assert.equal(end.push, OPENING.pushTo);
});

test("segments sit inside the pinned scroll, in order", () => {
  for (const seg of [OPENING.hinge, OPENING.push]) {
    assert.ok(seg.from >= 0 && seg.to <= OPENING.screens && seg.from < seg.to);
  }
  assert.ok(OPENING.hinge.to < OPENING.screens, "the open slab holds before the pin ends");
});
