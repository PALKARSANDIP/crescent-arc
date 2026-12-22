"use client";

import { useEffect, useRef } from "react";
import { loadMotion } from "@/lib/motion/loadMotion";
import { isEnabled } from "@/config/flags";
import { CHAPTERS, STILLS, VILLA, VILLA_SHOTS, type ChapterId } from "@/config/villa";
import { depthUrl, frameInfo, frameUrls, imageInfo, mediaUrl, movesUrl } from "@/lib/media";
import { SCRUB, clamp01, planTour, tourState, type ShotView } from "@/lib/motion/timeline";
import { Reel } from "@/lib/webgl/reel";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { StageChip } from "@/components/shared/StageChip";
import { AutoVideo } from "@/components/shared/AutoVideo";
import { Arrow } from "@/components/shared/Arrow";
import { Accent, plain } from "@/components/shared/Accent";

export type ShotCopy = Record<"lot" | "room" | "detail" | "alt", string>;
export type TourCopy = Record<"mark" | "title" | "line" | "hint" | "skip" | "listHeading" | "render" | "begin" | "altLive", string> & {
  shots: Record<ChapterId, ShotCopy>;
};

/** the chapters that end in an invitation */
const INVITES: readonly ChapterId[] = ["pool", "outro"];

// The villa tour: one walk on one pinned canvas. The drone circles the house and comes in under
// the arch, the camera goes from room to room and out through the glass doors to the pool, and
// the drone lifts off again over the sea wall. The camera never stops while the visitor scrolls.
// Without WebGL, with reduced motion or with the flag off, the opening picture stays and the
// rooms follow as a list of stills.
export function VillaTour({ copy }: { copy: TourCopy }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const captions = useRef<HTMLOListElement>(null);
  const rail = useRef<HTMLOListElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const poster = frameInfo(VILLA.poster);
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
        // a room's picture is fetched at the size it is shown, so it is never stretched soft
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const box = canvas.current!.getBoundingClientRect();
        const shown = Math.max(box.width, box.height * (16 / 9)) * dpr * (1 + 0.2);
        const size = (name: string) => {
          const { widths } = imageInfo(name);
          return widths.find((w) => w >= 1024 && w >= shown) ?? widths[widths.length - 1];
        };
        let cover = 1;
        let drawn = false;
        let reel: Reel;
        try {
          reel = new Reel(canvas.current!, {
            sources: VILLA_SHOTS.map((s) =>
              s.film.kind === "film"
                ? { urls: frameUrls(s.media), vp: s.vp, moves: movesUrl(s.media) }
                : { urls: [mediaUrl(`${s.media}-${size(s.media)}.webp`)], vp: s.vp, depth: depthUrl(s.media) },
            ),
            imageAspect: 16 / 9,
            onReady: () => {
              drawn = true;
              gsap.to(canvas.current, { autoAlpha: cover, duration: 0.6 });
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

        // a film's pace (how much each frame changes) comes from the media table
        const shots = VILLA_SHOTS.map((s) => (s.film.kind === "film" ? { ...s.film, pace: frameInfo(s.media).pace } : s.film));
        const plan = planTour(shots);
        const pool = shots.findIndex((f) => f.kind === "live");
        const items = Array.from(captions.current!.children) as HTMLElement[];
        const marks = Array.from(rail.current!.children) as HTMLElement[];
        const head = { x: 0 };
        // 1 when the scroll has come to rest: a film then settles on its nearest real frame, so the
        // picture the visitor stops on is as sharp as the footage
        const rest = { at: 0 };
        let chapter = -1;
        let words = false;
        const source = (v: ShotView) => ({ source: v.index, frame: v.frame + (Math.round(v.frame) - v.frame) * rest.at, push: v.push, zoom: v.zoom, at: v.at });
        const apply = (x: number) => {
          const s = tourState(x, shots, plan);
          reel.set({ a: source(s.a), b: s.b && source(s.b), t: s.t, kind: s.b ? VILLA_SHOTS[s.b.index].into : "fade" });
          // the clip loads and plays only around its own shot
          const near = String(x > plan.from[pool] - 1.5 && x < plan.to[pool] + 0.5);
          if (live.current!.dataset.near !== near) live.current!.dataset.near = near;
          // at the pool the canvas lifts off the live clip, which follows the same slow zoom
          if (s.cover !== cover) {
            cover = s.cover;
            if (drawn) gsap.set(canvas.current, { autoAlpha: cover, overwrite: true });
          }
          if (cover < 1) {
            const [x0, y0] = s.a.at;
            gsap.set(live.current, { scale: s.a.zoom, transformOrigin: `${x0 * 100}% ${y0 * 100}%` });
          }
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
        const travel = () => {
          if (rest.at > 0) rest.at = Math.max(0, rest.at - 0.2);
          apply(head.x);
          // once the camera has stopped
          gsap.killTweensOf(rest);
          gsap.to(rest, { at: 1, duration: 0.5, delay: 0.12, ease: "sine.inOut", onUpdate: () => apply(head.x) });
        };

        // the scroll leads; the camera follows a moment behind, so it glides instead of jumping
        gsap.to(head, {
          x: plan.screens,
          ease: "none",
          onUpdate: travel,
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${window.innerHeight * plan.screens}`,
            pin: true,
            scrub: SCRUB,
            invalidateOnRefresh: true,
            onRefresh: () => {
              reel.resize();
              apply(head.x);
            },
          },
        });

        // the room leans a little toward the pointer, as if the visitor turned their head
        const look = { x: 0, y: 0 };
        const lookX = gsap.quickTo(look, "x", { duration: 1.4, ease: "power3", onUpdate: () => reel.look(look.x, look.y) });
        const lookY = gsap.quickTo(look, "y", { duration: 1.4, ease: "power3" });
        const onMove = (e: PointerEvent) => {
          lookX((e.clientX / window.innerWidth - 0.5) * 0.16);
          lookY((e.clientY / window.innerHeight - 0.5) * 0.1);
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
          <picture>
            <source type="image/avif" srcSet={mediaUrl(`${VILLA.poster}-poster.avif`)} />
            <img
              src={mediaUrl(`${VILLA.poster}-poster.webp`)}
              alt={copy.shots.orbit.alt}
              width={poster.width}
              height={poster.height}
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <div ref={live} className="tour__live" data-film>
            <AutoVideo name={VILLA.pool.live} label={copy.altLive} />
          </div>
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
