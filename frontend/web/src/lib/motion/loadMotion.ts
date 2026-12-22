"use client";

// GSAP, ScrollTrigger and Lenis are not needed to paint the first screen, so they load
// right after it, once, and every feature shares the same instances.
type Motion = {
  gsap: typeof import("gsap").gsap;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
  Lenis: typeof import("lenis").default;
};

let pending: Promise<Motion> | null = null;

export function loadMotion(): Promise<Motion> {
  pending ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger"), import("lenis")]).then(([g, st, l]) => {
    g.gsap.registerPlugin(st.ScrollTrigger);
    document.fonts?.ready.then(() => st.ScrollTrigger.refresh());
    return { gsap: g.gsap, ScrollTrigger: st.ScrollTrigger, Lenis: l.default };
  });
  return pending;
}
