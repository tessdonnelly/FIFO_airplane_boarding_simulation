import { flushSync } from "react-dom";

const REVEAL_MS = 650;

/**
 * Runs `apply` (a state change that restyles the whole page) and reveals the result as a circle growing out of `origin`.
 * Falls back to an instant change where the browser has no View Transitions or the reader asked for less motion.
 */
export function revealFrom(origin: Element, apply: () => void): void {
  const applyNow = () => flushSync(apply);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (typeof document.startViewTransition !== "function" || reducedMotion) {
    applyNow();
    return;
  }

  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  // Far enough to reach the corner of the window farthest from the origin.
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  // The browser screenshots the page, runs the callback, then animates from the screenshot to the live page.
  const transition = document.startViewTransition(applyNow);
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: REVEAL_MS, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" },
      );
    })
    // A skipped transition (hidden tab, a second jump mid-flight) rejects `ready`; the state change still applied.
    .catch(() => {});
}
