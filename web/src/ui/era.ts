import { createContext, useContext } from "react";

/** Which version of the site is showing: the 2013 original or the 2026 rebuild. Same model, different presentation. */
export type Era = "2013" | "2026";

const YEAR_PARAM = "year";

/** The era named by a query string such as "?year=2026", or null when it names none. */
export function parseEra(search: string): Era | null {
  const year = new URLSearchParams(search).get(YEAR_PARAM);
  return year === "2013" || year === "2026" ? year : null;
}

/** `href` with its year parameter set to `era`, leaving the rest of the address alone. */
export function withEra(href: string, era: Era): string {
  const url = new URL(href);
  url.searchParams.set(YEAR_PARAM, era);
  return url.toString();
}

/** The era in the page address, or null when there is none or no page (server rendering). */
export function readEraFromAddress(): Era | null {
  return typeof window === "undefined" ? null : parseEra(window.location.search);
}

/** Puts the era in the address without adding a history entry, so a copied link opens in the same year. */
export function writeEraToAddress(era: Era): void {
  window.history.replaceState(null, "", withEra(window.location.href, era));
}

/** Colors and shapes for the two plane canvases. A canvas cannot read CSS variables, so each era's values live here. */
export interface CanvasPalette {
  emptySeat: string;
  aisle: string;
  /** Row numbers and column letters. Matches --muted in styles.css for the same era. */
  label: string;
  walking: string;
  steppingOut: string;
  seated: string;
  /** The small dot at the center of a passenger who is carrying a bag. */
  bag: string;
  firstClass: string;
  /** The marker on a taken seat in the boarding plan, and the ring that separates it from the seat color. */
  taken: string;
  takenRing: string;
  /** Boarding order, first group to last. Lightness rises along the ramp so the order survives grayscale. */
  rampStops: readonly string[];
  seatCornerRadius: number;
  /** Plain names for colors the page's prose refers to, kept beside the values they describe. */
  walkingName: string;
  bagName: string;
}

export const CANVAS_PALETTES: Record<Era, CanvasPalette> = {
  // The colors the 2013 animation used.
  "2013": {
    emptySeat: "#dee2e6",
    aisle: "#f1f3f5",
    label: "#626b73",
    walking: "#111111",
    steppingOut: "#e03131",
    seated: "#2b8a3e",
    bag: "#ffffff",
    firstClass: "#adb5bd",
    taken: "#212529",
    takenRing: "#ffffff",
    rampStops: ["#440154", "#3b528b", "#21908d", "#5dc863", "#fde725"],
    seatCornerRadius: 0,
    walkingName: "black",
    bagName: "white",
  },
  // Same roles on a dark cabin: every ramp stop is at least 4.5:1 against the canvas background.
  "2026": {
    emptySeat: "#313d5e",
    aisle: "#151d33",
    label: "#9aa6c0",
    walking: "#f1f5f9",
    steppingOut: "#ff6b6b",
    seated: "#4ade80",
    bag: "#0b1020",
    firstClass: "#7a869f",
    taken: "#0b1020",
    takenRing: "#ffffff",
    rampStops: ["#7c6cf0", "#4a90f0", "#22b8cf", "#5fd68a", "#f4e04d"],
    seatCornerRadius: 4,
    walkingName: "white",
    bagName: "dark",
  },
};

export const EraContext = createContext<Era>("2013");

export function useEra(): Era {
  return useContext(EraContext);
}

export function useCanvasPalette(): CanvasPalette {
  return CANVAS_PALETTES[useEra()];
}
