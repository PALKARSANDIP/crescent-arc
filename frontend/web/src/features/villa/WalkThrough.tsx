"use client";

import { useEffect, useRef, useState } from "react";
import { loadMotion } from "@/lib/motion/loadMotion";
import { depthUrl, mediaUrl } from "@/lib/media";
import { Reel } from "@/lib/webgl/reel";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { StageChip } from "@/components/shared/StageChip";
import { Accent } from "@/components/shared/Accent";

export type WalkRoom = { id: string; image: string; lot: string; room: string; detail: string; alt: string };
export type WalkCopy = Record<"lot" | "heading" | "line" | "hint" | "prev" | "next" | "roomsLabel" | "render", string> & { rooms: WalkRoom[] };

/** how far the camera stands inside a room: enough picture beyond the frame to look around in */
const STAND = 0.35;
/** how far the eye can turn, as a share of the picture */
const LOOK = { x: 0.32, y: 0.14 };

// A walk through the house. Each room is held large; dragging turns the eye around it, and
// stepping to the next room walks the camera forward into it. Without WebGL, or with
// reduced motion, the room's picture shows and the buttons change rooms at once.
export function WalkThrough({ copy }: { copy: WalkCopy }) {
  const rooms = copy.rooms;
  const [index, setIndex] = useState(0);
  const [looked, setLooked] = useState(false);
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const go = useRef<(to: number) => void>((to) => setIndex(to));

  useEffect(() => {
    let cancelled = false;
    let revert = () => {};
    loadMotion().then(({ gsap }) => {
      if (cancelled) return;
      const mm = gsap.matchMedia();
      revert = () => mm.revert();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const section = root.current!;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        // measured on the frame around the canvas: the canvas itself is not laid out until the walk is on
        const box = canvas.current!.parentElement!.getBoundingClientRect();
        const shown = Math.max(box.width, box.height * (16 / 9)) * dpr * (1 + STAND);
        const size = [1600, 2400].find((w) => w >= shown) ?? 2400;
        let reel: Reel;
        try {
          reel = new Reel(canvas.current!, {
            sources: rooms.map((r) => ({ url: mediaUrl(`${r.image}-${size}.webp`), vp: [0.5, 0.5] as const, depth: depthUrl(r.image) })),
            imageAspect: 16 / 9,
            onReady: () => gsap.to(canvas.current, { autoAlpha: 1, duration: 0.6 }),
            onLost: () => {
              section.dataset.cinema = "off";
            },
          });
        } catch {
          return; // no WebGL: the pictures stay
        }
        section.dataset.cinema = "on";
        reel.resize();

        let current = 0;
        let moving = false;
        const eye = { x: 0, y: 0 };
        const view = (source: number, push = STAND) => ({ source, push });
        const draw = () => reel.look(eye.x, eye.y);
        reel.set({ a: view(0), b: null, t: 0, kind: "fade" });

        // drag to look around: the scene follows the hand, then settles with a little weight
        const toX = gsap.quickTo(eye, "x", { duration: 0.9, ease: "power3", onUpdate: draw });
        const toY = gsap.quickTo(eye, "y", { duration: 0.9, ease: "power3", onUpdate: draw });
        let glance: ReturnType<typeof gsap.timeline> | null = null;

        // the pictures load when the visitor is two screens away
        const io = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            reel.load();
            io.disconnect();
            // a slow glance left and right says the room can be looked around
            const look = { x: 0 };
            glance = gsap
              .timeline({ delay: 1.2, onUpdate: () => toX(look.x) })
              .to(look, { x: -0.16, duration: 1.8, ease: "sine.inOut" })
              .to(look, { x: 0.12, duration: 2.2, ease: "sine.inOut" })
              .to(look, { x: 0, duration: 1.6, ease: "sine.inOut" });
          },
          { rootMargin: "200% 0px" },
        );
        io.observe(section);

        let drag: { x: number; y: number; ex: number; ey: number } | null = null;
        const el = stage.current!;
        const down = (e: PointerEvent) => {
          if ((e.target as HTMLElement).closest("button")) return;
          // only the opening glance stops; the eye's own followers keep working
          glance?.kill();
          glance = null;
          drag = { x: e.clientX, y: e.clientY, ex: eye.x, ey: eye.y };
          el.setPointerCapture(e.pointerId);
          el.dataset.dragging = "true";
          setLooked(true);
        };
        const move = (e: PointerEvent) => {
          if (!drag) return;
          const r = el.getBoundingClientRect();
          toX(gsap.utils.clamp(-LOOK.x, LOOK.x, drag.ex - ((e.clientX - drag.x) / r.width) * 0.8));
          toY(gsap.utils.clamp(-LOOK.y, LOOK.y, drag.ey - ((e.clientY - drag.y) / r.height) * 0.5));
        };
        const up = () => {
          drag = null;
          el.dataset.dragging = "false";
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);

        // to the next room: the camera walks forward through this one as the next appears
        go.current = (to: number) => {
          if (moving || to === current) return;
          moving = true;
          setIndex(to);
          const from = current;
          const walk = { t: 0 };
          toX(0);
          toY(0);
          gsap.to(walk, {
            t: 1,
            duration: 1.6,
            ease: "power2.inOut",
            onUpdate: () => {
              reel.look(eye.x, eye.y);
              reel.set({ a: view(from, STAND + walk.t * 0.55), b: view(to, STAND * (0.55 + 0.45 * walk.t)), t: walk.t, kind: "fade" });
            },
            onComplete: () => {
              current = to;
              moving = false;
              reel.set({ a: view(to), b: null, t: 0, kind: "fade" });
            },
          });
        };

        const onResize = () => reel.resize();
        window.addEventListener("resize", onResize);
        return () => {
          io.disconnect();
          window.removeEventListener("resize", onResize);
          el.removeEventListener("pointerdown", down);
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", up);
          el.removeEventListener("pointercancel", up);
          go.current = (to) => setIndex(to);
          reel.dispose();
          section.dataset.cinema = "off";
        };
      });
    });
    return () => {
      cancelled = true;
      revert();
    };
    // the rooms are fixed for the life of the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const room = rooms[index];
  const prev = (index + rooms.length - 1) % rooms.length;
  const next = (index + 1) % rooms.length;

  return (
    <section ref={root} id="walk" className="slab walk-section px-gutter py-section" data-tone="slab" data-cinema="off" aria-labelledby="walk-title">
      <div className="daynight__head mb-8 md:mb-10">
        <div className="flex flex-col gap-5">
          <p className="lot">
            <span className="t-mark text-crayon">{copy.lot}</span>
            <StageChip stage="render" label={copy.render} />
          </p>
          <h2 id="walk-title" className="t-display">
            <Accent text={copy.heading} />
          </h2>
        </div>
        <p className="max-w-[26rem] text-vein">{copy.line}</p>
      </div>

      <div ref={stage} className="walk" data-dragging="false">
        <ResponsiveImage key={room.id} name={room.image} alt={room.alt} sizes="100vw" className="walk__picture" />
        <canvas ref={canvas} className="walk__canvas" data-film aria-hidden="true" />

        <p className="walk__hint glass t-mark" data-film data-hidden={looked} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
            <path d="M3 12h18M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" />
          </svg>
          {copy.hint}
        </p>

        <div className="walk__words glass" aria-live="polite">
          <p className="lot">
            <span className="t-mark text-crayon">{room.lot}</span>
          </p>
          <h3 className="t-title">{room.room}</h3>
          <p className="text-vein">{room.detail}</p>
        </div>

        <div className="walk__nav glass">
          <button type="button" onClick={() => go.current(prev)} aria-label={`${copy.prev}: ${rooms[prev].room}`}>
            <span aria-hidden="true">←</span>
          </button>
          <span className="t-mark" aria-hidden="true">
            {String(index + 1).padStart(2, "0")} / {String(rooms.length).padStart(2, "0")}
          </span>
          <button type="button" className="walk__next" onClick={() => go.current(next)} aria-label={`${copy.next}: ${rooms[next].room}`}>
            <span className="t-mark" aria-hidden="true">
              {rooms[next].room}
            </span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <ul className="walk__rooms" aria-label={copy.roomsLabel}>
        {rooms.map((r, i) => (
          <li key={r.id}>
            <button type="button" aria-pressed={i === index} onClick={() => go.current(i)}>
              <span className="t-mark">{String(i + 1).padStart(2, "0")}</span>
              {r.room}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
