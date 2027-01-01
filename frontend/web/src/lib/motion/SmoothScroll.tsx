"use client";

import { useEffect } from "react";
import { loadMotion } from "./loadMotion";
import { goTo, setScroller } from "./scroller";

// One loop for everything: GSAP's ticker drives Lenis, and every Lenis scroll updates
// ScrollTrigger. In-page links go through goTo, which glides to near sections and
// hides long jumps behind a curtain. With reduced motion: native scroll, native jumps.
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop = () => {};
    let cancelled = false;
    loadMotion().then(({ gsap, ScrollTrigger, Lenis }) => {
      if (cancelled) return;
      const lenis = new Lenis({ lerp: 0.06, wheelMultiplier: 0.7, touchMultiplier: 0.9 });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setScroller(lenis);

      const onClick = (e: MouseEvent) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const link = (e.target as Element | null)?.closest?.('a[href^="#"]');
        const id = link?.getAttribute("href")?.slice(1);
        const target = id ? document.getElementById(id) : null;
        if (!target) return;
        e.preventDefault();
        goTo(target);
      };
      document.addEventListener("click", onClick);

      stop = () => {
        document.removeEventListener("click", onClick);
        setScroller(null);
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);
  return null;
}
