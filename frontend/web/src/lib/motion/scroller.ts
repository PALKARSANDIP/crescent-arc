// Moves the page to a section. Near targets glide; far ones hide the jump behind a brief
// curtain, so pinned films are never seen racing past. With reduced motion there is no
// smooth scroller and the browser jumps as usual.
type Scroller = {
  scrollTo: (target: HTMLElement | number, options?: { immediate?: boolean; duration?: number; force?: boolean; onComplete?: () => void }) => void;
  stop: () => void;
  start: () => void;
};

let scroller: Scroller | null = null;

export function setScroller(next: Scroller | null) {
  scroller = next;
}

/** Holds the page still, for example while a dialog is open. */
export function holdScroll(hold: boolean) {
  if (hold) scroller?.stop();
  else scroller?.start();
}

function land(target: HTMLElement) {
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

/** Glides to a scroll position, for moving within a pinned section. */
export function glideTo(y: number) {
  if (scroller) scroller.scrollTo(y, { duration: 1.2 });
  else window.scrollTo({ top: y, behavior: "smooth" });
}

export function goTo(target: HTMLElement) {
  const s = scroller;
  if (!s) {
    target.scrollIntoView();
    land(target);
    return;
  }
  const distance = Math.abs(target.getBoundingClientRect().top);
  if (distance < window.innerHeight * 1.5) {
    s.scrollTo(target, { duration: 1.4, onComplete: () => land(target) });
    return;
  }
  const curtain = document.createElement("div");
  curtain.className = "curtain";
  curtain.setAttribute("aria-hidden", "true");
  document.body.append(curtain);
  requestAnimationFrame(() => requestAnimationFrame(() => (curtain.dataset.on = "true")));
  window.setTimeout(() => {
    s.scrollTo(target, { immediate: true, force: true });
    land(target);
    window.setTimeout(() => {
      curtain.dataset.on = "false";
      window.setTimeout(() => curtain.remove(), 800);
    }, 260);
  }, 420);
}
