// The opening as numbers. One unit is one screen (window height) of scrolling.
// This file has no imports so tests can run it directly; the speed limits below are tested.

export type Segment = { from: number; to: number };

/** Seconds a scrubbed animation takes to catch up with the scroll: the weight behind every pin. */
export const SCRUB = 0.9;

export const OPENING = {
  /** total pinned scroll, in screens */
  screens: 2.6,
  /** the two halves swing open on their outer hinges */
  hinge: { from: 0, to: 1.7 } as Segment,
  /** degrees each half turns when fully open */
  hingeDegrees: 104,
  /** the window grows from this scale to 1 while the slab opens */
  windowScaleFrom: 0.86,
  /** the room inside the window: the camera keeps moving in, slowly, until the pin lets go */
  push: { from: 0.3, to: 2.6 } as Segment,
  pushTo: 1.06,
} as const;

/** Upper bounds for any part of the opening, per screen of scrolling. Keep motion slow. */
export const LIMITS = {
  degreesPerScreen: 130,
  scalePerScreen: 0.2,
  framesPerScreen: 30,
  revealPerScreen: 1.7,
} as const;

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function progressIn(screens: number, seg: Segment): number {
  return clamp01((screens - seg.from) / (seg.to - seg.from));
}

/** Sine in-out: starts and ends at rest, like a heavy slab. */
export function easeStone(t: number): number {
  return (1 - Math.cos(Math.PI * t)) / 2;
}

export type OpeningState = {
  /** degrees, applied as -hinge on the left half and +hinge on the right */
  hinge: number;
  /** 0 to 1: how dark the turning stone becomes */
  shade: number;
  windowScale: number;
  /** scale of the room inside the window */
  push: number;
  /** 0 to 1: the scroll hint fades as soon as the slab moves */
  hint: number;
};

export function openingState(screens: number): OpeningState {
  const h = easeStone(progressIn(screens, OPENING.hinge));
  return {
    hinge: h * OPENING.hingeDegrees,
    shade: Math.min(1, h * 1.4) * 0.6,
    windowScale: OPENING.windowScaleFrom + (1 - OPENING.windowScaleFrom) * h,
    push: 1 + (OPENING.pushTo - 1) * progressIn(screens, OPENING.push),
    hint: 1 - clamp01(screens / 0.15),
  };
}

// ---------- The villa tour ----------
// The tour is one walk on one pinned canvas. A "film" plays drone footage; a "room" is a still the
// camera moves into; "live" is a still that hands over to a looping clip of the same view.
// The camera never stops: every shot moves for the whole time it can be seen, also while the next
// one is appearing. All lengths are in screens.

/** Relative camera speed along a film: [frame, speed] pairs, straight lines between them.
 *  1 is the film's own even pace. It lets a film start and end at the speed of its neighbours. */
export type SpeedCurve = readonly (readonly [number, number])[];

type ShotBase = {
  /** screens from the moment the shot starts to appear until it is gone */
  screens: number;
  /** screens the hand-over from the shot before takes; it is part of both shots' time */
  over?: number;
  /** zoom that lines this shot up with the last one, about a point from the image's top left */
  zoom?: number;
  at?: readonly [number, number];
  /** when each chapter's words come and go, as shares of the shot's own time. Between chapters,
   *  while one shot hands over to the next, the picture stands alone. */
  chapters: readonly (readonly [number, number])[];
};
/** pace: how far the camera goes in each step (frames - 1 values), from the media table */
export type TourShot =
  | (ShotBase & { kind: "film"; frames: number; speed?: SpeedCurve; pace?: readonly number[] })
  | (ShotBase & { kind: "room" })
  | (ShotBase & { kind: "live" });

export const TOUR = {
  /** the usual hand-over between two shots (its rate stays under LIMITS.revealPerScreen) */
  over: 0.8,
  /** how fast a room's camera moves in, per screen (under LIMITS.scalePerScreen) */
  push: 0.195,
  /** the last shot holds before the pin lets go */
  tail: 0.4,
  /** the canvas gives way to the live clip, and takes over again, in this many screens */
  liveFade: 0.6,
  /** how fast the picture under the live clip grows, per screen */
  liveZoom: 0.07,
} as const;

function speedAt(curve: SpeedCurve, frame: number): number {
  if (frame <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [f1, v1] = curve[i];
    const [f0, v0] = curve[i - 1];
    if (frame <= f1) return v0 + ((v1 - v0) * (frame - f0)) / (f1 - f0);
  }
  return curve[curve.length - 1][1];
}

/**
 * Where each frame of a film sits along its scroll, from 0 to `length` screens. Each step gets
 * scrolling in proportion to how far the camera goes in it (smoothed, so the speed never
 * flickers), but at least 1 / maxRate screens.
 */
export function paceMap(pace: readonly number[], length: number, maxRate: number, speed?: SpeedCurve): number[] {
  const n = pace.length;
  const min = 1 / maxRate;
  const smooth = pace.map((_, i) => {
    let sum = 0;
    let count = 0;
    for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) (sum += pace[k], count++);
    return sum / count / (speed ? speedAt(speed, i) : 1);
  });
  // find the scale at which the steps fill the length exactly
  let lo = 0;
  let hi = 1;
  const total = (k: number) => smooth.reduce((s, p) => s + Math.max(min, k * p), 0);
  while (total(hi) < length && hi < 1e9) hi *= 2;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (total(mid) > length) hi = mid;
    else lo = mid;
  }
  const steps = smooth.map((p) => Math.max(min, lo * p));
  const scale = length / steps.reduce((s, x) => s + x, 0);
  const at = [0];
  for (const s of steps) at.push(at[at.length - 1] + s * scale);
  at[n] = length;
  return at;
}

/** the (fractional) frame shown `pos` screens into a film laid out by paceMap */
function frameAt(map: readonly number[], pos: number): number {
  if (pos <= 0) return 0;
  const last = map.length - 1;
  if (pos >= map[last]) return last;
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (map[mid] <= pos) lo = mid;
    else hi = mid;
  }
  return lo + (pos - map[lo]) / (map[hi] - map[lo]);
}

export type TourPlan = {
  /** when each shot starts to appear, and when it is gone */
  from: number[];
  to: number[];
  /** where each of a film's frames sits along its time */
  maps: (number[] | null)[];
  /** when each chapter's words come and go, over the whole tour */
  chapters: [number, number][];
  screens: number;
};

export function planTour(shots: readonly TourShot[]): TourPlan {
  const from: number[] = [];
  const to: number[] = [];
  const maps: (number[] | null)[] = [];
  const chapters: [number, number][] = [];
  shots.forEach((shot, i) => {
    const start = i > 0 ? to[i - 1] - (shot.over ?? TOUR.over) : 0;
    from.push(start);
    to.push(start + shot.screens);
    maps.push(
      shot.kind === "film"
        ? paceMap(shot.pace?.length === shot.frames - 1 ? shot.pace : Array<number>(shot.frames - 1).fill(1), shot.screens, LIMITS.framesPerScreen * 0.99, shot.speed)
        : null,
    );
    for (const [a, b] of shot.chapters) chapters.push([start + a * shot.screens, b >= 1 ? Infinity : start + b * shot.screens]);
  });
  return { from, to, maps, chapters, screens: to[to.length - 1] + TOUR.tail };
}

/** zoom: how much the picture is enlarged about `at` (1 is none) */
export type ShotView = { index: number; frame: number; push: number; zoom: number; at: readonly [number, number] };
const CENTRE = [0.5, 0.5] as const;
export type TourState = {
  /** the shot underneath */
  a: ShotView;
  /** the shot arriving, or null between hand-overs */
  b: ShotView | null;
  /** 0 to 1 through the hand-over from a to b */
  t: number;
  /** the chapter the camera has reached */
  chapter: number;
  /** its words are showing */
  words: boolean;
  /** 0 to 1: how much the canvas covers the live clip */
  cover: number;
};

function view(shots: readonly TourShot[], plan: TourPlan, i: number, x: number): ShotView {
  const shot = shots[i];
  const pos = Math.min(Math.max(x - plan.from[i], 0), shot.screens);
  const at = shot.at ?? CENTRE;
  const zoom = shot.zoom ?? 1;
  if (shot.kind === "film") return { index: i, frame: frameAt(plan.maps[i]!, pos), push: 0, zoom, at };
  if (shot.kind === "room") return { index: i, frame: 0, push: pos * TOUR.push, zoom, at };
  // under the live clip the picture only zooms, so the clip can follow it exactly; the camera
  // starts to move into it as the canvas takes over again
  const leave = i < shots.length - 1 ? plan.from[i + 1] - plan.from[i] : Infinity;
  return { index: i, frame: 0, push: Math.max(0, pos - leave) * (TOUR.push - TOUR.liveZoom), zoom: zoom + pos * TOUR.liveZoom, at };
}

/** how much of the canvas shows over a live clip: all of it during hand-overs, none in between */
function coverAt(shots: readonly TourShot[], plan: TourPlan, x: number): number {
  const i = shots.findIndex((s) => s.kind === "live");
  if (i < 0) return 1;
  const open = i > 0 ? plan.to[i - 1] : 0;
  const close = i < shots.length - 1 ? plan.from[i + 1] : plan.screens;
  return Math.max(1 - clamp01((x - open) / TOUR.liveFade), clamp01((x - (close - TOUR.liveFade)) / TOUR.liveFade));
}

export function tourState(x: number, shots: readonly TourShot[], plan: TourPlan): TourState {
  const last = shots.length - 1;
  let i = 0;
  while (i < last && x >= plan.to[i]) i++;
  let chapter = -1;
  while (chapter < plan.chapters.length - 1 && x >= plan.chapters[chapter + 1][0]) chapter++;
  const words = chapter >= 0 && x < plan.chapters[chapter][1];
  const a = view(shots, plan, i, x);
  const cover = coverAt(shots, plan, x);
  if (i < last && x > plan.from[i + 1]) {
    const t = (x - plan.from[i + 1]) / (plan.to[i] - plan.from[i + 1]);
    return { a, b: view(shots, plan, i + 1, x), t, chapter, words, cover };
  }
  return { a, b: null, t: 0, chapter, words, cover };
}

// ---------- Morning to night ----------

export const DAYNIGHT = {
  /** the plan holds while the day passes over it */
  screens: 2.6,
  /** morning at the start of this stretch, night at its end */
  hours: { from: 0.3, to: 2.3 } as Segment,
} as const;

/** 0 = morning, 1 = sunset, 2 = night */
export function dayNightHour(screens: number): number {
  return progressIn(screens, DAYNIGHT.hours) * 2;
}

/** where in the pinned stretch a given hour (0 to 2) is shown, in screens */
export function dayNightAt(hour: number): number {
  return DAYNIGHT.hours.from + (hour / 2) * (DAYNIGHT.hours.to - DAYNIGHT.hours.from);
}
