"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { loadMotion } from "@/lib/motion/loadMotion";
import type { Stage } from "@/config/site";
import { isEnabled } from "@/config/flags";
import { SCRUB } from "@/lib/motion/timeline";
import { Accent } from "@/components/shared/Accent";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { StageChip } from "@/components/shared/StageChip";

// A walk past slabs leaning on their A-frames. Wide screens with motion: the section pins
// and the slabs pass sideways, each turning as it goes by. Otherwise: native scrolling.
export type YardItem = { id: string; image: string; ratio: number; stage: Stage; stageLabel: string; lot: string; room: string; detail: string; alt: string };

export function Yard({ heading, intro, items }: { heading: string; intro: string; items: YardItem[] }) {
  const root = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!isEnabled("pinnedYard")) return;
    let cancelled = false;
    let revert = () => {};
    loadMotion().then(({ gsap }) => {
      if (cancelled) return;
      const mm = gsap.matchMedia();
      revert = () => mm.revert();
      mm.add("(min-width: 48rem) and (prefers-reduced-motion: no-preference)", () => {
        const section = root.current!;
        section.dataset.pinned = "on";
        const distance = () => track.current!.scrollWidth - window.innerWidth;
        const walk = gsap.to(track.current, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: pin.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: SCRUB,
            invalidateOnRefresh: true,
          },
        });
        gsap.utils.toArray<HTMLElement>(".yard__frame", section).forEach((frame) => {
          gsap.fromTo(
            frame,
            { rotateY: -16 },
            { rotateY: 16, ease: "none", scrollTrigger: { trigger: frame, containerAnimation: walk, start: "left right", end: "right left", scrub: true } },
          );
          gsap.fromTo(
            frame.querySelector("img"),
            { xPercent: -3 },
            { xPercent: 3, ease: "none", scrollTrigger: { trigger: frame, containerAnimation: walk, start: "left right", end: "right left", scrub: true } },
          );
        });
        return () => {
          section.dataset.pinned = "off";
        };
      });
    });
    return () => {
      cancelled = true;
      revert();
    };
  }, []);

  return (
    <section ref={root} id="work" className="yard stone" data-tone="stone" data-pinned="off" aria-labelledby="yard-title">
      <div ref={pin} className="flex min-h-svh flex-col justify-center gap-10 py-24">
        <div className="flex flex-col gap-4 px-gutter md:flex-row md:items-end md:justify-between">
          <h2 id="yard-title" className="t-display">
            <Accent text={heading} />
          </h2>
          <p className="measure text-ink-soft md:max-w-[34ch] md:text-right">{intro}</p>
        </div>
        <ul ref={track} className="yard__track" role="list">
          {items.map((space) => (
            <li key={space.id} className="yard__slab" style={{ perspective: "1400px" }}>
              <figure className="flex flex-col gap-4">
                <p className="lot">
                  <span className="t-mark crayon">{space.lot}</span>
                  <StageChip stage={space.stage} label={space.stageLabel} />
                </p>
                <div className="yard__frame" style={{ "--ratio": space.ratio } as CSSProperties}>
                  <ResponsiveImage
                    name={space.image}
                    alt={space.alt}
                    sizes="(min-width: 48rem) 48rem, 92vw"
                    className="block h-full"
                    imgClassName="h-full w-full object-cover"
                  />
                </div>
                <figcaption>
                  <span className="block font-semibold text-ink">{space.room}</span>
                  <span className="block text-ink-soft">{space.detail}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
