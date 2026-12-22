"use client";

import { useEffect, useRef, useState } from "react";

// One light bar over the whole page. Sections still declare data-tone: over the
// opening slab, before it moves, the bar hides its action so the slab's own shows alone.
export type HeaderCopy = { skip: string; home: string; label: string; villa: string; work: string; process: string; begin: string };

export function Header({ copy }: { copy: HeaderCopy }) {
  const t = (k: keyof HeaderCopy) => copy[k];
  const [tone, setTone] = useState<"slab" | "stone">("slab");
  const [solid, setSolid] = useState(false);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("[data-tone]")];
    let frame = 0;
    const probe = () => {
      frame = 0;
      const y = (bar.current?.offsetHeight ?? 64) / 2;
      const under = sections.find((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= y && r.bottom > y && r.height > 0;
      });
      if (under) setTone(under.dataset.tone as "slab" | "stone");
      setSolid(window.scrollY > window.innerHeight * 0.9);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(probe);
    };
    probe();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // one light bar everywhere: the page has no dark surfaces
  const surface = "text-ink bg-stone/95 shadow-[0_1px_0_0_var(--color-stone-shade)]";

  return (
    <header ref={bar} className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${surface}`}>
      <a href="#main" className="visually-hidden">
        {t("skip")}
      </a>
      <div className="flex items-center justify-between gap-6 px-gutter py-4">
        <a href="#villa" className="wordmark no-underline" aria-label={t("home")}>
          Crescent Arc
        </a>
        <nav aria-label={t("label")} className="flex items-center gap-6 sm:gap-9">
          <a href="#villa" className="link-quiet hidden sm:inline">
            {t("villa")}
          </a>
          <a href="#work" className="link-quiet hidden sm:inline">
            {t("work")}
          </a>
          <a href="#process" className="link-quiet hidden sm:inline">
            {t("process")}
          </a>
          <a
            href="#begin"
            className={`btn !py-3 transition-opacity duration-500 btn--ink ${tone === "slab" && !solid ? "invisible opacity-0" : ""}`}
          >
            {t("begin")}
          </a>
        </nav>
      </div>
    </header>
  );
}
