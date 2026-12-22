"use client";

import { useEffect, useRef } from "react";
import { loadMotion } from "@/lib/motion/loadMotion";
import { site } from "@/config/site";
import { isEnabled } from "@/config/flags";
import { OPENING, SCRUB, openingState } from "@/lib/motion/timeline";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { Arrow } from "@/components/shared/Arrow";
import { Accent } from "@/components/shared/Accent";

// The studio's chapter: the slab opens on a room, and the camera keeps moving into it.
// Without script, with reduced motion, or with the flag off, the slab stays closed.
export type OpeningCopy = Record<"name" | "line" | "begin" | "hint" | "lot" | "caption" | "alt", string>;

export function Opening({ copy, stage }: { copy: OpeningCopy; stage: string }) {
  const t = (k: keyof OpeningCopy) => copy[k];
  const root = useRef<HTMLElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const seamMark = useRef<HTMLSpanElement>(null);
  const foot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isEnabled("cinematicOpening")) return;
    let cancelled = false;
    let revert = () => {};
    loadMotion().then(({ gsap }) => {
      if (cancelled) return;
      const mm = gsap.matchMedia();
      revert = () => mm.revert();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const section = root.current!;
        section.dataset.cinema = "on";

        const apply = (screens: number) => {
          const s = openingState(screens);
          gsap.set(left.current, { rotateY: -s.hinge, "--shade": s.shade, visibility: s.hinge > 100 ? "hidden" : "visible" });
          gsap.set(right.current, { rotateY: s.hinge, "--shade": s.shade, visibility: s.hinge > 100 ? "hidden" : "visible" });
          gsap.set(win.current, { scale: s.windowScale });
          gsap.set(room.current, { scale: s.push });
          gsap.set(hint.current, { autoAlpha: s.hint });
          gsap.set([seamMark.current, foot.current], { autoAlpha: Math.max(0, 1 - s.hinge / 25) });
        };

        // the scroll position leads; the slab follows a moment behind, with weight
        const head = { x: 0 };
        gsap.to(head, {
          x: OPENING.screens,
          ease: "none",
          onUpdate: () => apply(head.x),
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${window.innerHeight * OPENING.screens}`,
            pin: true,
            scrub: SCRUB,
            invalidateOnRefresh: true,
            onRefresh: () => apply(head.x),
          },
        });

        // a slight, slow tilt of the window toward the pointer: depth without spectacle
        const fine = window.matchMedia("(pointer: fine)").matches;
        const tiltX = gsap.quickTo(win.current, "rotationX", { duration: 1.6, ease: "power3" });
        const tiltY = gsap.quickTo(win.current, "rotationY", { duration: 1.6, ease: "power3" });
        const onMove = (e: PointerEvent) => {
          tiltY((e.clientX / window.innerWidth - 0.5) * 5);
          tiltX((e.clientY / window.innerHeight - 0.5) * -4);
        };
        if (fine) window.addEventListener("pointermove", onMove);

        return () => {
          window.removeEventListener("pointermove", onMove);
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
    <>
      <section ref={root} id="top" className="opening" data-tone="slab" data-cinema="off" aria-labelledby="opening-title">
        <div className="opening__stage">
          <div className="opening__room text-stone">
            <div ref={win} className="opening__window">
              <div ref={room} className="opening__picture">
                <ResponsiveImage name={site.opening.image} alt={t("alt")} sizes="100vw" />
              </div>
            </div>
            <div className="opening__label glass">
              <p className="lot">
                <span className="t-mark text-crayon">{t("lot")}</span>
                <span className="chip" data-stage="render">
                  {stage}
                </span>
              </p>
              <p className="text-vein">{t("caption")}</p>
            </div>
          </div>

          <div ref={left} className="opening__half opening__half--left">
            <h2 id="opening-title" className="opening__inscription t-name text-stone">
              <Accent text={t("name")} />
            </h2>
          </div>
          <div ref={right} className="opening__half opening__half--right">
            <span className="opening__inscription t-name text-stone" aria-hidden="true">
              <Accent text={t("name")} />
            </span>
          </div>
          <div
            ref={foot}
            className="absolute inset-x-0 bottom-0 flex flex-col gap-6 px-gutter pb-8 sm:flex-row sm:items-end sm:justify-between sm:pb-10"
          >
            <p className="max-w-[26rem] text-vein">{t("line")}</p>
            <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end">
              <a href="#begin" className="btn whitespace-nowrap">
                {t("begin")}
                <Arrow />
              </a>
              <p ref={hint} className="t-mark text-vein">
                {t("hint")}
              </p>
            </div>
          </div>
          <span
            ref={seamMark}
            className="pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 whitespace-nowrap t-mark text-crayon"
            aria-hidden="true"
          >
            {t("lot")}
          </span>
        </div>
      </section>

    </>
  );
}
