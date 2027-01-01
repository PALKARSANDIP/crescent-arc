// The opening as numbers. One unit is one screen (window height) of scrolling.
// This file has no imports so tests can run it directly; the speed limits below are tested.

export type Segment = { from: number; to: number };

/** Seconds a scrubbed animation takes to catch up with the scroll: the weight behind every pin. */
export const SCRUB = 1.2;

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
  /** sideways camera slide, in picture widths */
  slidePerScreen: 0.012,
  /** how fast a picture is enlarged while the camera passes from it into the next one (up to the
   *  door, through the door), as the natural log of its size: 0.45 is about 1.57 times per screen */
  passPerScreen: 0.45,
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
// The tour is one walk on one pinned canvas, through still pictures that each have a depth map.
// In every shot the camera walks toward the opening the next one is reached through, and may also
// slide sideways, which by the depth reads as circling. The camera never stops: every shot moves
// for the whole time it can be seen, also while the next one is appearing. All lengths are in screens.

export type TourShot = {
  /** screens from the moment the shot starts to appear until it is gone */
  screens: number;
  /** screens the hand-over from the shot before takes; it is part of both shots' time */
  over?: number;
  /** how much the picture is enlarged from the start: room around it for the sideways slide */
  zoom?: number;
  /** share of the tour's walking speed this shot walks in at (at most 1) */
  pace?: number;
  /** how far the camera slides sideways over the whole shot, in picture widths (negative: to the left) */
  orbit?: number;
  /** when each chapter's words come and go, as shares of the shot's own time. Between chapters,
   *  while one shot hands over to the next, the picture stands alone. */
  chapters: readonly (readonly [number, number])[];
};

export const TOUR = {
  /** the usual hand-over between two shots (its rate stays under LIMITS.revealPerScreen) */
  over: 1.2,
  /** how fast the camera walks in, per screen (under LIMITS.scalePerScreen) */
  push: 0.195,
  /** the last shot holds before the pin lets go */
  tail: 0.4,
} as const;

export type TourPlan = {
  /** when each shot starts to appear, and when it is gone */
  from: number[];
  to: number[];
  /** when each chapter's words come and go, over the whole tour */
  chapters: [number, number][];
  screens: number;
};

export function planTour(shots: readonly TourShot[]): TourPlan {
  const from: number[] = [];
  const to: number[] = [];
  const chapters: [number, number][] = [];
  shots.forEach((shot, i) => {
    const start = i > 0 ? to[i - 1] - (shot.over ?? TOUR.over) : 0;
    from.push(start);
    to.push(start + shot.screens);
    for (const [a, b] of shot.chapters) chapters.push([start + a * shot.screens, b >= 1 ? Infinity : start + b * shot.screens]);
  });
  return { from, to, chapters, screens: to[to.length - 1] + TOUR.tail };
}

/** push: how far the camera has walked in; zoom: how much the picture is enlarged;
 *  pan: how far it has slid sideways from the middle of its slide, in picture widths */
export type ShotView = { index: number; push: number; zoom: number; pan: number };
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
};

function view(shots: readonly TourShot[], plan: TourPlan, i: number, x: number): ShotView {
  const shot = shots[i];
  const pos = Math.min(Math.max(x - plan.from[i], 0), shot.screens);
  return { index: i, push: pos * TOUR.push * Math.min(1, shot.pace ?? 1), zoom: shot.zoom ?? 1, pan: (shot.orbit ?? 0) * (pos / shot.screens - 0.5) };
}

export function tourState(x: number, shots: readonly TourShot[], plan: TourPlan): TourState {
  const last = shots.length - 1;
  let i = 0;
  while (i < last && x >= plan.to[i]) i++;
  let chapter = -1;
  while (chapter < plan.chapters.length - 1 && x >= plan.chapters[chapter + 1][0]) chapter++;
  const words = chapter >= 0 && x < plan.chapters[chapter][1];
  const a = view(shots, plan, i, x);
  if (i < last && x > plan.from[i + 1]) {
    const t = (x - plan.from[i + 1]) / (plan.to[i] - plan.from[i + 1]);
    return { a, b: view(shots, plan, i + 1, x), t, chapter, words };
  }
  return { a, b: null, t: 0, chapter, words };
}

// ---------- Passing into the next picture ----------
// Up to the front door and through it, one picture does not dissolve into the next: the camera
// passes on. The next picture starts small, set over the spot this one heads for (its vp), and grows
// to its full size while this one is enlarged around the same spot. A nearer picture of the same wall
// ("closer") grows exactly as fast as this one, so the two stay in register; the room beyond an open
// door ("portal") grows slower than the door frame, which is near the camera and passes it.

export type Pass = {
  /** how large the next picture starts, as a share of its full size */
  inside: number;
  /** how much this picture is enlarged over the hand-over; 1 / inside if not given (the same wall) */
  zoom?: number;
};

/** near: how much the picture being left is enlarged; far: the size of the picture being reached;
 *  shift: 0 to 1, how far the next picture has moved from this one's spot to its own place */
export function passAt(t: number, pass: Pass): { near: number; far: number; shift: number } {
  const u = clamp01(t);
  const zoom = pass.zoom ?? 1 / pass.inside;
  // the room grows by the same steps as the frame, only smaller ones: inside × near ^ p ends at 1
  const p = Math.log(1 / pass.inside) / Math.log(zoom);
  const near = zoom ** u;
  const far = pass.inside * near ** p;
  return { near, far, shift: pass.inside < 1 ? (far - pass.inside) / (1 - pass.inside) : u };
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
