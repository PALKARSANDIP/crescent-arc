# System design

1. **Overview.** Static showcase site for a concept interior studio. See `PROJECT_BRIEF.md`.
2. **Architecture.** npm workspaces monorepo. `frontend/web` is a Next.js App Router app built as a static export to `frontend/web/out`. `media/raw` (not in git) holds originals; `npm run media` copies the chosen ones (listed in `media/manifest.json`) to `media/approved` and writes AVIF and WebP sizes, render frames and clips to `frontend/web/public/media`, plus `src/generated/media.json`. No server code.
3. **Modules.** See `MODULE_PLAN.md`.
4. **Data model.** A *space* is a room image with a *stage*: render, site or built. A *shot* (`config/villa.ts`) is one step of the villa tour: a film (frame set), a room (still with a depth map) or the live pool, with the point its camera heads for, its length in screens and the hand-over it arrives with. A *chapter* is a set of words shown over part of a shot. The tour's timing is computed from the shot list by `planTour` in `lib/motion/timeline.ts`.
5. **Events.** None. Analytics events, when a provider is chosen, go through one `track()` service and use `domain.action` names (`enquiry.submitted`).
6. **API.** None.
7. **Authentication.** None.
8. **Queues and workers.** None.
9. **Scheduled jobs.** None.
10. **AI.** None.
11. **Integrations.** WhatsApp (`wa.me` link) when `site.contact.whatsapp` is set. Fonts (Instrument Serif, Hanken Grotesk) are self-hosted from Fontsource.
12. **Infrastructure.** Any static host or S3 and CloudFront. `NEXT_PUBLIC_CDN_BASE_URL` prefixes media URLs. Cache `/_next/static` and `/media` for a year; HTML for minutes.
13. **Observability.** None yet. Error boundaries mark where reporting will hook in.
14. **Feature flags.** `villaTour`, `cinematicOpening`, `pinnedYard`, `enquiryForm` in `config/flags.ts`.
15. **Error codes.** None. Form messages are in the messages file.
16. **Security.** No secrets, cookies or storage. Form input is validated (Yup) and stripped of control characters before it leaves the page. Set a Content Security Policy on the host: `script-src 'self'`, `img-src 'self' blob: data:`, `media-src 'self'`.
17. **Glossary.** *Slab*: the green marble surface. *Seam*: the vertical line the page is mirrored on. *Lot mark*: the yard label on each room. *Stage*: render, site or built.

## Behaviour on weaker devices

- The page opens with the villa tour (`features/villa/VillaTour.tsx`): one walk by one camera on one pinned WebGL canvas (`lib/webgl/reel.ts`). The drone circles the house and comes in under the arch, then foyer, living room, mandir, bedroom, bath, kids' room, dining room, out through the glass doors to the pool (where the canvas lifts off a looping clip of the same view), and the drone again over the sea wall to the gate, where the enquiry link appears. Then morning to night, which pins and turns from morning through sunset to night as the visitor scrolls (`DAYNIGHT` in `timeline.ts`; the hour buttons glide to their moment; with reduced motion they switch at once); then the walk-through (`WalkThrough.tsx`): each room large on a WebGL canvas, dragged to look around, with next/previous and a room list. Without JavaScript, without WebGL or with reduced motion, the tour is its opening picture followed by a list of stills, the pool last.
- Every tour film loads coarse to fine (every 8th frame first), and the pool walk loads only when the visitor is two screens away.
- The studio opening is a slab that swings open on one render still (the main bedroom), which keeps pushing in slowly. Without JavaScript or with reduced motion it stays a closed slab with the name and the action.
- With reduced motion: no smooth scrolling, no pinning, no autoplay; videos show controls.
- Without WebGL: the marble is drawn by SVG turbulence.
- **How the tour stays one movement.** (1) The camera never stops: every shot moves for as long as it can be seen, also during a hand-over (tested). (2) The orbit and the arrival are one film, `villa-flight`, made by `media/tools/join.py`: RIFE makes the 8 frames missing between the two clips, and one frame in each wide step of the arrival. (3) `npm run media` measures the camera's move in each step of a film as an affine map (`scripts/align.mjs`, written to `moves.json`). The shader bends both neighbouring frames to the camera's place between them before it blends, so a slow scroll shows one moving picture and not two pictures on top of each other. (4) The same moves give each film its pace: a step gets scrolling in proportion to how far the camera goes, times a speed curve (`speed`) that brings the film in and out at the speed of its neighbours, never faster than the tested 30 frames per screen. (5) Where two pictures show the same view (arrival and foyer, walk and pool) the second starts at a measured zoom that lies exactly on the first. (6) Between rooms the camera walks through (`into: "through"`): the far end of a room, where the camera is heading, turns into the next room first and what stands beside the camera goes last. The order comes from the room's depth map (`media/tools/depth.py`, Depth Anything V2; red channel). The camera itself moves by a very soft copy of the depth (green channel), because exact depth bends window frames. (7) When the scroll rests, a film settles on its nearest real frame. Words show only between hand-overs.
- **Speed.** Pictures are fetched for the current shot, the three after it and the one before. Only the frames near the camera, and up to 12 ahead, are decoded off the main thread (`createImageBitmap`) and kept on the GPU within a memory budget (160 MB, or 80 MB on phones and small machines), so drawing never waits on a decode or an upload. The pool clip loads and plays only around its own shot. The shader sharpens by one source pixel (strongest on the 720p films) and adds a fine grain.
- Narrow screens get 560 px render frames and a vertical list of rooms.
- Script budget: 210 KB gzipped for the home page, checked after every build.
