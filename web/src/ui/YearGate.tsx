import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import type { Era } from "./era";
import { PlaneIcon } from "./PlaneIcon";

/** How long the plane takes to fly into the chosen year before the gate closes. Matches the departure rules in styles.css. */
const DEPART_MS = 550;

const CHOICES: { era: Era; line: string }[] = [
  { era: "2013", line: "The original senior design project." },
  { era: "2026", line: "The same model, rebuilt for today." },
];

/** The opening question. Covers the page until a year is picked; the page behind it is inert meanwhile. */
export function YearGate({ onChoose }: { onChoose: (era: Era) => void }) {
  const [departing, setDeparting] = useState<Era | null>(null);
  const gate = useRef<HTMLDivElement>(null);

  // Focus starts on the dialog, not a choice: a screen reader announces the question, and Tab reaches 2013 first.
  useEffect(() => {
    gate.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!departing) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => onChoose(departing), reducedMotion ? 0 : DEPART_MS);
    return () => window.clearTimeout(timer);
  }, [departing, onChoose]);

  // Tab cycles through the choices: an inert page stops focus reaching it, but does not stop Tab leaving the gate.
  const keepFocusInside = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const choices = event.currentTarget.querySelectorAll<HTMLButtonElement>("button");
    const first = choices[0];
    const last = choices[choices.length - 1];
    const focused = document.activeElement;
    const leaving = event.shiftKey ? focused === first || focused === event.currentTarget : focused === last;
    if (!leaving) return;
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  };

  return (
    <div
      ref={gate}
      tabIndex={-1}
      className="year-gate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="year-gate-title"
      data-departing={departing ?? undefined}
      onKeyDown={keepFocusInside}
    >
      <div className="year-gate-choices">
        {CHOICES.map(({ era, line }) => (
          <button
            key={era}
            type="button"
            className={`year-choice is-${era}`}
            // The first pick stands: a second click during the departure does nothing.
            onClick={() => setDeparting((current) => current ?? era)}
          >
            <span className="year-choice-year">{era}</span>
            <span className="year-choice-line">{line}</span>
            <span className="year-choice-board">{`Board ${era}`}</span>
          </button>
        ))}
      </div>
      <div className="year-gate-question">
        <h2 id="year-gate-title">What year is it?</h2>
        <p>Pick one to board. You can switch any time.</p>
      </div>
      <div className="year-gate-plane" aria-hidden="true">
        <PlaneIcon />
      </div>
    </div>
  );
}
