// The villa tour: which media each shot shows and how the camera treats it.
// The villa is fictional; every picture in the tour is a render.
import type { TourShot } from "../lib/motion/timeline";

export type ChapterId = "orbit" | "arrive" | "foyer" | "living" | "mandir" | "bedroom" | "bath" | "kids" | "dining" | "pool" | "outro";

export type VillaShot = {
  /** the chapters this shot tells, in order: keys under villa.shots in the messages file */
  chapters: readonly ChapterId[];
  film: TourShot;
  /** frame set or image name from media/manifest.json */
  media: string;
  /** the picture shown in the still tour, without the canvas; none for a film */
  still?: string;
  /** where the camera heads, from the image's top left, 0 to 1: the doorway, arch or window
   *  through which the next shot is reached */
  vp: readonly [number, number];
  /** how the shot takes over: a dissolve between pictures that match, or walking through */
  into: "fade" | "through";
};

const room = (screens: number): TourShot => ({ kind: "room", screens, chapters: [[0.27, 0.68]] });

// One walk, one camera. It circles the house, comes in under the arch, goes from room to room and
// out through the glass doors to the pool, then lifts off over the sea wall. Each shot heads for
// the opening the next one is reached through, and starts at the speed the last one ended.
export const VILLA_SHOTS: readonly VillaShot[] = [
  // the orbit and the arrival, joined into one film (media/tools/join.py)
  { chapters: ["orbit", "arrive"], film: { kind: "film", frames: 206, screens: 9, speed: [[0, 0.8], [60, 0.9], [90, 1.5], [165, 1.5], [185, 0.75], [205, 0.35]], chapters: [[0, 0.12], [0.44, 0.74]] }, media: "villa-flight", vp: [0.5, 0.5], into: "fade" },
  // the film ends on this very view, 1.139 times closer: the still starts there, so no cut is seen
  { chapters: ["foyer"], film: { kind: "room", screens: 2.2, over: 0.7, zoom: 1.139, at: [-0.012, -0.016], chapters: [[0.24, 0.68]] }, media: "villa-foyer", still: "villa-foyer", vp: [0.505, 0.55], into: "fade" },
  { chapters: ["living"], film: room(2.2), media: "villa-living", still: "villa-living", vp: [0.29, 0.6], into: "through" },
  { chapters: ["mandir"], film: room(2.1), media: "villa-mandir", still: "villa-mandir", vp: [0.5, 0.52], into: "through" },
  { chapters: ["bedroom"], film: room(2.1), media: "villa-bedroom", still: "villa-bedroom", vp: [0.62, 0.55], into: "through" },
  { chapters: ["bath"], film: room(2.1), media: "villa-bath", still: "villa-bath", vp: [0.5, 0.5], into: "through" },
  { chapters: ["kids"], film: room(2.1), media: "villa-kids", still: "villa-kids", vp: [0.47, 0.6], into: "through" },
  // the camera leaves the dining room by its glass doors, and the next film starts at them
  { chapters: ["dining"], film: room(2.2), media: "villa-dining", still: "villa-dining", vp: [0.72, 0.5], into: "through" },
  { chapters: [], film: { kind: "film", frames: 124, screens: 4.5, speed: [[0, 0.35], [22, 1.1], [80, 1.1], [123, 0.6]], chapters: [] }, media: "villa-to-pool", vp: [0.7, 0.55], into: "through" },
  // the walk ends on the view of the live clip, 1.019 times wider
  { chapters: ["pool"], film: { kind: "live", screens: 3.1, over: 0.6, zoom: 1.019, at: [0.59, 0.55], chapters: [[0.16, 0.7]] }, media: "villa-pool-view", still: "villa-pool", vp: [0.62, 0.52], into: "fade" },
  { chapters: ["outro"], film: { kind: "film", frames: 96, screens: 5.6, over: 1, speed: [[0, 0.35], [20, 1.1], [65, 1.1], [95, 0.45]], chapters: [[0.62, 1]] }, media: "villa-outro", vp: [0.5, 0.5], into: "through" },
];

/** every chapter in the order it is told */
export const CHAPTERS: readonly ChapterId[] = VILLA_SHOTS.flatMap((s) => s.chapters);

/** the shots with a still, for the tour without the canvas and the walk-through */
export const STILLS = VILLA_SHOTS.filter((s): s is VillaShot & { still: string } => !!s.still);

export const VILLA = {
  /** the tour's first frame, shown before anything loads */
  poster: "villa-flight",
  dayNight: { day: "villa-cutaway-day", sunset: "villa-cutaway-sunset", night: "villa-cutaway-night" },
  /** the looping clip that plays under the canvas at the pool, and its still */
  pool: { live: "villa-pool-live", still: "villa-pool" },
  /**
   * Rooms that can be opened on the cutaway, where each one sits in that picture (0 to 1 from
   * its top left). Only rooms visible with the roof off: the bedrooms are upstairs, removed.
   */
  hotspots: [
    { id: "foyer", at: [0.78, 0.55] },
    { id: "living", at: [0.545, 0.41] },
    { id: "dining", at: [0.605, 0.37] },
    { id: "mandir", at: [0.68, 0.5] },
    { id: "pool", at: [0.21, 0.67] },
  ],
} as const;

export type HotspotId = (typeof VILLA.hotspots)[number]["id"];
