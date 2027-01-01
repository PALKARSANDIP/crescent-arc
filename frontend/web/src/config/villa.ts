// The villa tour: which media each shot shows and how the camera treats it.
// The villa is fictional; every picture in the tour is a render.
import type { Pass, TourShot } from "../lib/motion/timeline";

export type ChapterId = "orbit" | "arrive" | "foyer" | "living" | "mandir" | "bedroom" | "bath" | "kids" | "dining" | "pool";

export type VillaShot = {
  /** the chapters this shot tells, in order: keys under villa.shots in the messages file */
  chapters: readonly ChapterId[];
  camera: TourShot;
  /** image name from media/manifest.json; each has a depth map */
  media: string;
  /** the picture shown for it in the still tour and the walk-through; none for the arrival */
  still?: string;
  /** where the camera heads, from the image's top left, 0 to 1: the doorway, arch or window
   *  through which the next shot is reached */
  vp: readonly [number, number];
  /** how the shot takes over: a dissolve, walking through, stepping in out of the sun, as a nearer
   *  picture of what the shot before was heading for, or through the doorway of the shot before */
  into: "fade" | "through" | "dip" | "closer" | "portal";
  /** how the camera passes on when the next shot comes "closer" or through a "portal": how large the
   *  next picture starts over this one's vp, and how much this one is enlarged meanwhile. For a portal,
   *  the open door from the image's top left (left, top, right, bottom), and its place in the depth
   *  order (the red channel of its depth map, 0 to 1): what stands nearer stays in front of the room */
  pass?: Pass & { door?: readonly [number, number, number, number]; depth?: number };
};

/** a room: the camera walks slowly toward its doorway and drifts a little sideways, each room the other way */
const room = (orbit: number): TourShot => ({ screens: 3.2, pace: 0.7, zoom: 1.025, orbit, chapters: [[0.3, 0.66]] });

// One walk, one camera, all of it on still pictures. It circles the house from the sea side, comes
// down to the drive, walks up to the open arched door and through it, goes from room to room and out
// through the dining room's glass doors to the pool. Each shot heads for the opening the next one is
// reached through, and the view turns toward it as the camera comes closer.
export const VILLA_SHOTS: readonly VillaShot[] = [
  // the drone view: the camera circles the house by its depth and heads for the arched door
  // (measured on the 4800 px picture: 3615 to 3725 across, 1665 to 1900 down)
  { chapters: ["orbit"], camera: { screens: 8, zoom: 1.04, orbit: 0.05, chapters: [[0, 0.11]] }, media: "villa-front", vp: [0.765, 0.655], into: "fade" },
  // on the drive, before the house: the camera walks up the steps toward the open door. The
  // threshold picture comes in over the door, in register, at its size here: the opening is 0.076 of
  // this picture wide and 0.214 of that one, and while the two cross, this one is seen about 1.25
  // times as large as that one
  { chapters: ["arrive"], camera: { screens: 5.8, over: 1.6, pace: 0.7, zoom: 1.03, orbit: 0.02, chapters: [[0.28, 0.48]] }, media: "villa-approach", vp: [0.637, 0.727], into: "through", pass: { inside: 0.43 } },
  // at the open door, looking in: the foyer's green marble wall is seen through it. The camera barely
  // moves here, so the foyer beyond is seen almost as large as in its own picture; then it walks
  // through the door, the frame passing on both sides, and the foyer grows only a little
  { chapters: [], camera: { screens: 7.2, over: 3, pace: 0.35, zoom: 1.02, chapters: [] }, media: "villa-threshold", vp: [0.578, 0.65], into: "closer", pass: { inside: 0.95, zoom: 2.4, door: [0.474, 0.472, 0.688, 1], depth: 0.2 } },
  // the foyer, seen from just inside that door
  { chapters: ["foyer"], camera: { screens: 5.6, over: 3, pace: 0.7, zoom: 1.025, orbit: 0.02, chapters: [[0.56, 0.76]] }, media: "villa-foyer", still: "villa-foyer", vp: [0.505, 0.55], into: "portal" },
  { chapters: ["living"], camera: room(-0.02), media: "villa-living", still: "villa-living", vp: [0.29, 0.6], into: "through" },
  { chapters: ["mandir"], camera: room(0.02), media: "villa-mandir", still: "villa-mandir", vp: [0.5, 0.52], into: "through" },
  { chapters: ["bedroom"], camera: room(-0.02), media: "villa-bedroom", still: "villa-bedroom", vp: [0.62, 0.55], into: "through" },
  { chapters: ["bath"], camera: room(0.02), media: "villa-bath", still: "villa-bath", vp: [0.5, 0.5], into: "through" },
  { chapters: ["kids"], camera: room(-0.02), media: "villa-kids", still: "villa-kids", vp: [0.47, 0.6], into: "through" },
  // the camera leaves the dining room by its glass doors, out onto the lawn
  { chapters: ["dining"], camera: room(0.02), media: "villa-dining", still: "villa-dining", vp: [0.72, 0.5], into: "through" },
  // the walk ends at the pool and stays there, with the invitation, until the pin lets go
  { chapters: ["pool"], camera: { screens: 4, pace: 0.7, zoom: 1.03, orbit: -0.03, chapters: [[0.2, 1]] }, media: "villa-pool", still: "villa-pool", vp: [0.62, 0.52], into: "through" },
];

/** every chapter in the order it is told */
export const CHAPTERS: readonly ChapterId[] = VILLA_SHOTS.flatMap((s) => s.chapters);

/** the shots with a still, for the tour without the canvas and the walk-through */
export const STILLS = VILLA_SHOTS.filter((s): s is VillaShot & { still: string } => !!s.still);

export const VILLA = {
  /** the tour's first picture, shown before anything loads */
  poster: "villa-front",
  dayNight: { day: "villa-cutaway-day", sunset: "villa-cutaway-sunset", night: "villa-cutaway-night" },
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
