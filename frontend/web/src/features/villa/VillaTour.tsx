"use client";

import { useEffect, useRef } from "react";
import { loadMotion } from "@/lib/motion/loadMotion";
import { isEnabled } from "@/config/flags";
import { CHAPTERS, STILLS, VILLA, VILLA_SHOTS, type ChapterId } from "@/config/villa";
import { depthUrl, imageInfo, mediaUrl } from "@/lib/media";
import { SCRUB, TOUR, clamp01, planTour, tourState, type ShotView } from "@/lib/motion/timeline";
import { Reel } from "@/lib/webgl/reel";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { StageChip } from "@/components/shared/StageChip";
import { Arrow } from "@/components/shared/Arrow";
import { Accent, plain } from "@/components/shared/Accent";

export type ShotCopy = Record<"lot" | "room" | "detail" | "alt", string>;
export type TourCopy = Record<"mark" | "title" | "line" | "hint" | "skip" | "listHeading" | "render" | "begin", string> & {
  shots: Record<ChapterId, ShotCopy>;
};

/** the chapters that end in an invitation */
const INVITES: readonly ChapterId[] = ["pool"];
/** how far the camera turns toward the pointer, sideways and up or down, in picture widths */
const LEAN = [0.014, 0.006] as const;
/** where the opening camera starts, to one side of its path, in picture widths */
const ENTER_SLIDE = 0.035;

// The villa tour: one walk on one pinned canvas, all of it on still pictures with depth. The camera
// circles the house, walks in through the arched door, goes from room to room and out through the
// glass doors to the pool. The camera never stops while the visitor scrolls.
// Without WebGL, with reduced motion or with the flag off, the opening picture stays and the
// rooms follow as a list of stills.
export function VillaTour({ copy }: { copy: TourCopy }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const captions = useRef<HTMLOListElement>(null);
  const rail = useRef<HTMLOListElement>(null);
  const told = CHAPTERS.slice(1);

  useEffect(() => {
    if (!isEnabled("villaTour")) return;
    let cancelled = false;
    let revert = () => {};
    loadMotion().then(({ gsap, ScrollTrigger }) => {
      if (cancelled) return;
      const mm = gsap.matchMedia();
      revert = () => mm.revert();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const section = root.current!;
        // a picture is fetched at the size it is shown, so it is never stretched soft
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        // measured on the window around the canvas: the canvas itself is not laid out until the tour is on
        const box = canvas.current!.parentElement!.getBoundingClientRect();
        const shown = Math.max(box.width, box.height * (16 / 9)) * dpr;
        // a phone may not hold a picture wider than 4096 on its GPU, and has the memory for less
        const most = window.innerWidth < 768 ? 2400 : 4800;
        // the size a shot is seen at when the camera has walked furthest into it
        const size = ({ media, camera }: (typeof VILLA_SHOTS)[number]) => {
          const closest = (camera.zoom ?? 1) * (1 + camera.screens * TOUR.push * Math.min(1, camera.pace ?? 1) * 0.55);
          const widths = imageInfo(media).widths.filter((w) => w <= most);
          return widths.find((w) => w >= 1024 && w >= shown * closest) ?? widths[widths.length - 1];
        };
        // the opening: the camera starts a little wide and to one side, and settles as the page opens
        const enter = { v: 1 };
        let reel: Reel;
        try {
          reel = new Reel(canvas.current!, {
            sources: VILLA_SHOTS.map((s) => ({ url: mediaUrl(`${s.media}-${size(s)}.webp`), vp: s.vp, depth: depthUrl(s.media), pass: s.pass })),
            imageAspect: 16 / 9,
            onReady: () => {
              gsap.to(canvas.current, { autoAlpha: 1, duration: 0.6 });
              gsap.to(enter, { v: 0, duration: 3.2, ease: "power2.out", onUpdate: () => apply(head.x) });
            },
            onLost: () => {
              section.dataset.cinema = "off";
              ScrollTrigger.refresh();
            },
          });
        } catch {
          return; // no WebGL: the still tour stays
        }
        section.dataset.cinema = "on";
        reel.resize();
        reel.load();

        const shots = VILLA_SHOTS.map((s) => s.camera);
        const plan = planTour(shots);
        const items = Array.from(captions.current!.children) as HTMLElement[];
        const marks = Array.from(rail.current!.children) as HTMLElement[];
        const head = { x: 0 };
        // where the pointer is, eased: the camera leans toward it, and by the depth the room turns
        const lean = { x: 0, y: 0 };
        let chapter = -1;
        let words = false;
        const source = (v: ShotView) => {
          const first = v.index === 0 ? enter.v : 0;
          return {
            source: v.index,
            push: v.push,
            zoom: v.zoom + first * 0.05,
            pan: [v.pan + lean.x - first * ENTER_SLIDE, lean.y] as const,
          };
        };
        const apply = (x: number) => {
          const s = tourState(x, shots, plan);
          reel.set({ a: source(s.a), b: s.b && source(s.b), t: s.t, kind: s.b ? VILLA_SHOTS[s.b.index].into : "fade" });
          gsap.set(intro.current, { autoAlpha: 1 - clamp01((x - 0.35) / 0.5) });
          gsap.set(hint.current, { autoAlpha: 1 - clamp01(x / 0.15) });
          if (s.words !== words || s.chapter !== chapter) {
            chapter = s.chapter;
            words = s.words;
            items.forEach((el, i) => (el.dataset.active = String(words && i + 1 === chapter)));
            marks.forEach((el, i) => {
              el.dataset.active = String(i === chapter);
              el.dataset.done = String(i < chapter);
            });
          }
        };

        // the scroll leads; the camera follows a moment behind, so it glides instead of jumping
        gsap.to(head, {
          x: plan.screens,
          ease: "none",
          onUpdate: () => apply(head.x),
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${window.innerHeight * plan.screens}`,
            pin: true,
            // the heaviest pin on the page: the camera glides on well after the hand leaves the wheel
            scrub: SCRUB * 1.3,
            invalidateOnRefresh: true,
            onRefresh: () => {
              reel.resize();
              apply(head.x);
            },
          },
        });

        const leanX = gsap.quickTo(lean, "x", { duration: 1.6, ease: "power3", onUpdate: () => apply(head.x) });
        const leanY = gsap.quickTo(lean, "y", { duration: 1.6, ease: "power3" });
        const onMove = (e: PointerEvent) => {
          leanX((e.clientX / window.innerWidth - 0.5) * 2 * LEAN[0]);
          leanY((e.clientY / window.innerHeight - 0.5) * 2 * LEAN[1]);
        };
        const fine = window.matchMedia("(pointer: fine)").matches;
        if (fine) window.addEventListener("pointermove", onMove);
        const onResize = () => reel.resize();
        window.addEventListener("resize", onResize);

        return () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("resize", onResize);
          reel.dispose();
          section.dataset.cinema = "off";
        };
      });
    });
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  return (
    <section ref={root} id="villa" className="tour" data-tone="slab" data-cinema="off" aria-labelledby="villa-title">
      <div className="tour__stage">
        <div className="tour__window">
          <ResponsiveImage name={VILLA.poster} alt={copy.shots.orbit.alt} sizes="100vw" priority />
          <canvas ref={canvas} data-film aria-hidden="true" />
        </div>
        <div className="tour__scrim" aria-hidden="true" />

        <div ref={intro} className="tour__intro glass">
          <p className="lot">
            <span className="t-mark text-crayon">{copy.mark}</span>
            <StageChip stage="render" label={copy.render} />
          </p>
          <h1 id="villa-title" className="t-display">
            <Accent text={copy.title} />
          </h1>
          <p className="measure max-w-[34rem] text-vein">{copy.line}</p>
        </div>

        <ol ref={captions} className="tour__captions" data-film>
          {told.map((id) => (
            <li key={id} className="tour__caption glass" data-active="false">
              <p className="lot">
                <span className="t-mark text-crayon">{copy.shots[id].lot}</span>
                <StageChip stage="render" label={copy.render} />
              </p>
              <h2 className="t-display">
                <Accent text={copy.shots[id].room} />
              </h2>
              <p className="max-w-[30rem] text-vein">{copy.shots[id].detail}</p>
              {INVITES.includes(id) && (
                <a href="#begin" className="btn self-start">
                  {copy.begin}
                  <Arrow />
                </a>
              )}
            </li>
          ))}
        </ol>

        <ol ref={rail} className="tour__rail" data-film aria-hidden="true">
          {CHAPTERS.map((id) => (
            <li key={id} data-active="false" data-done="false">
              <span>{plain(copy.shots[id].room)}</span>
            </li>
          ))}
        </ol>

        <div className="tour__aside">
          <p ref={hint} className="t-mark text-vein" data-film>
            {copy.hint}
          </p>
          <a href="#daynight" className="t-mark link-quiet text-vein" data-film>
            {copy.skip}
          </a>
        </div>
      </div>

      <div className="tour__list px-gutter py-section">
        <h2 className="visually-hidden">{copy.listHeading}</h2>
        <ol className="grid gap-x-[calc(var(--spacing-gutter)*2)] gap-y-16 md:grid-cols-2">
          {STILLS.map(({ chapters: [id], still }) => (
            <li key={id}>
              <figure className="flex flex-col gap-4">
                <ResponsiveImage name={still} alt={copy.shots[id].alt} sizes="(min-width: 48rem) 50vw, 100vw" imgClassName="w-full" />
                <figcaption className="flex flex-col gap-3">
                  <p className="lot">
                    <span className="t-mark text-crayon">{copy.shots[id].lot}</span>
                    <StageChip stage="render" label={copy.render} />
                  </p>
                  <h3 className="t-title">{plain(copy.shots[id].room)}</h3>
                  <p className="max-w-[30rem] text-vein">{copy.shots[id].detail}</p>
                </figcaption>
              </figure>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
