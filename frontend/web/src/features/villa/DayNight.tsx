"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { VILLA } from "@/config/villa";
import { DAYNIGHT, SCRUB, dayNightAt, dayNightHour, easeStone } from "@/lib/motion/timeline";
import { loadMotion } from "@/lib/motion/loadMotion";
import { glideTo, holdScroll } from "@/lib/motion/scroller";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { StageChip } from "@/components/shared/StageChip";
import { Accent } from "@/components/shared/Accent";

export type RoomCard = { id: string; lot: string; room: string; detail: string; alt: string; image: string; at: readonly [number, number] };
export type DayNightCopy = Record<
  "lot" | "heading" | "line" | "label" | "hint" | "day" | "sunset" | "night" | "altDay" | "altSunset" | "altNight" | "render" | "pins" | "close",
  string
> & { rooms: RoomCard[] };

const STOPS = [
  { key: "day", hour: 0 },
  { key: "sunset", hour: 1 },
  { key: "night", hour: 2 },
] as const;

function HourIcon({ hour }: { hour: 0 | 1 | 2 }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      {hour === 0 && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
        </>
      )}
      {hour === 1 && (
        <>
          <path d="M6 16a6 6 0 0 1 12 0" />
          <path d="M2.5 16h19M12 5.5V8M5.2 9.2l1.6 1.6M18.8 9.2l-1.6 1.6M7 19.5h10" />
        </>
      )}
      {hour === 2 && <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />}
    </svg>
  );
}

// The villa from above with its roof lifted off. Three pictures matched pixel for pixel.
// With motion, the section holds still while scrolling turns morning into sunset into night,
// so the change is seen without being looked for; the hour buttons glide to their moment.
// With reduced motion, the buttons change the hour directly. Pins on the plan open each
// room in a card. On wide screens the plan leans toward the pointer and the pins float above it.
export function DayNight({ copy }: { copy: DayNightCopy }) {
  const [nearest, setNearest] = useState<"day" | "sunset" | "night">("day");
  const [room, setRoom] = useState<RoomCard | null>(null);
  const tween = useRef(0);
  const hourRef = useRef(0);
  const pinned = useRef<{ start: number } | null>(null);
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const control = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  // the hour lives in CSS variables, so scrolling does not re-render the section
  const show = (hour: number) => {
    hourRef.current = hour;
    tilt.current?.style.setProperty("--hour", String(hour * 100));
    control.current?.style.setProperty("--hour", String(hour));
    setNearest(hour < 0.5 ? "day" : hour < 1.5 ? "sunset" : "night");
  };

  useEffect(() => () => cancelAnimationFrame(tween.current), []);

  useEffect(() => {
    let cancelled = false;
    let revert = () => {};
    loadMotion().then(({ gsap }) => {
      if (cancelled) return;
      const mm = gsap.matchMedia();
      revert = () => mm.revert();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = section.current!;
        el.dataset.pinned = "on";
        const head = { x: 0 };
        const walk = gsap.to(head, {
          x: DAYNIGHT.screens,
          ease: "none",
          onUpdate: () => show(dayNightHour(head.x)),
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: () => `+=${window.innerHeight * DAYNIGHT.screens}`,
            pin: true,
            scrub: SCRUB,
            invalidateOnRefresh: true,
            onRefresh: (self) => {
              pinned.current = { start: self.start };
              show(dayNightHour(head.x));
            },
          },
        });
        pinned.current = { start: walk.scrollTrigger!.start };
        return () => {
          pinned.current = null;
          el.dataset.pinned = "off";
        };
      });
      mm.add("(min-width: 48rem) and (prefers-reduced-motion: no-preference)", () => {
        // the plan rises from a tilt as it comes into view, like a model set on the table
        gsap.fromTo(
          stage.current,
          { rotateX: 14, scale: 0.94, transformPerspective: 1800, transformOrigin: "50% 100%" },
          { rotateX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: section.current, start: "top bottom", end: "top top", scrub: SCRUB } },
        );
        if (!window.matchMedia("(pointer: fine)").matches) return;
        const el = tilt.current!;
        const rx = gsap.quickTo(el, "rotationX", { duration: 1.2, ease: "power3" });
        const ry = gsap.quickTo(el, "rotationY", { duration: 1.2, ease: "power3" });
        const onMove = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 7);
          rx(((e.clientY - r.top) / r.height - 0.5) * -5);
        };
        const onLeave = () => {
          rx(0);
          ry(0);
        };
        el.addEventListener("pointermove", onMove);
        el.addEventListener("pointerleave", onLeave);
        return () => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerleave", onLeave);
        };
      });
    });
    return () => {
      cancelled = true;
      revert();
    };
    // show only touches refs and a state setter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const alt = { day: copy.altDay, sunset: copy.altSunset, night: copy.altNight }[nearest];

  function pick(target: number) {
    cancelAnimationFrame(tween.current);
    if (pinned.current) {
      glideTo(pinned.current.start + dayNightAt(target) * window.innerHeight);
      return;
    }
    const from = hourRef.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || from === target) {
      show(target);
      return;
    }
    const start = performance.now();
    const duration = 600 + Math.abs(target - from) * 700;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      show(from + (target - from) * easeStone(t));
      if (t < 1) tween.current = requestAnimationFrame(step);
    };
    tween.current = requestAnimationFrame(step);
  }

  function open(card: RoomCard) {
    setRoom(card);
    dialog.current?.showModal();
    holdScroll(true);
  }

  return (
    <section ref={section} id="daynight" className="slab daynight-section px-gutter" data-tone="slab" data-pinned="off" aria-labelledby="daynight-title">
      <div className="daynight__head">
        <div className="flex flex-col gap-5">
          <p className="lot">
            <span className="t-mark text-crayon">{copy.lot}</span>
            <StageChip stage="render" label={copy.render} />
          </p>
          <h2 id="daynight-title" className="t-display">
            <Accent text={copy.heading} />
          </h2>
        </div>
        <p className="max-w-[26rem] text-vein">{copy.line}</p>
      </div>

      <div ref={stage} className="daynight__stage">
        <div ref={tilt} className="daynight__tilt" style={{ "--hour": 0 } as CSSProperties}>
          <div className="daynight">
            <div className="daynight__pictures" role="img" aria-label={alt}>
              <ResponsiveImage name={VILLA.dayNight.day} alt="" sizes="100vw" className="daynight__layer" />
              <ResponsiveImage name={VILLA.dayNight.sunset} alt="" sizes="100vw" className="daynight__layer daynight__layer--sunset" />
              <ResponsiveImage name={VILLA.dayNight.night} alt="" sizes="100vw" className="daynight__layer daynight__layer--night" />
            </div>
          </div>
          <ul className="daynight__pins" aria-label={copy.pins}>
            {copy.rooms.map((card, i) => (
              <li key={card.id} style={{ "--x": card.at[0], "--y": card.at[1] } as CSSProperties}>
                <button type="button" className="pin" aria-haspopup="dialog" aria-label={card.room} onClick={() => open(card)}>
                  <span className="pin__mark" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="pin__label" aria-hidden="true">
                    {card.room}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div ref={control} className="daynight__control glass" role="group" aria-label={copy.label} style={{ "--hour": 0 } as CSSProperties}>
        <span className="daynight__marker" aria-hidden="true" />
        {STOPS.map((s) => (
          <button key={s.key} type="button" aria-pressed={nearest === s.key} onClick={() => pick(s.hour)}>
            <HourIcon hour={s.hour} />
            <span className="t-mark">{copy[s.key]}</span>
          </button>
        ))}
      </div>
      <p className="daynight__hint t-mark" aria-hidden="true">
        {copy.hint}
      </p>

      <dialog
        ref={dialog}
        className="room-card"
        aria-labelledby="room-card-title"
        onClose={() => {
          setRoom(null);
          holdScroll(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        {room && (
          <div className="room-card__body glass">
            <ResponsiveImage key={room.id} name={room.image} alt={room.alt} sizes="(min-width: 64rem) 40rem, 100vw" className="room-card__picture" imgClassName="w-full" priority />
            <div className="room-card__words">
              <p className="lot">
                <span className="t-mark text-crayon">{room.lot}</span>
                <StageChip stage="render" label={copy.render} />
              </p>
              <h3 id="room-card-title" className="t-title">
                {room.room}
              </h3>
              <p className="text-vein">{room.detail}</p>
              <form method="dialog" className="mt-auto">
                <button className="btn" autoFocus>
                  {copy.close}
                </button>
              </form>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
