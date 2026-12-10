import { describe, expect, it } from "vitest";
import { CANVAS_PALETTES, parseEra, readEraFromAddress, withEra } from "./era";

describe("parseEra", () => {
  it("reads either year from the query string", () => {
    expect(parseEra("?year=2013")).toBe("2013");
    expect(parseEra("?seed=7&year=2026")).toBe("2026");
  });

  it("names no era when the year is missing or is not one of the two", () => {
    expect(parseEra("")).toBeNull();
    expect(parseEra("?year=")).toBeNull();
    expect(parseEra("?year=1999")).toBeNull();
    expect(parseEra("?year=2026abc")).toBeNull();
  });
});

describe("withEra", () => {
  it("adds the year and keeps the rest of the address", () => {
    expect(withEra("https://example.test/app/?seed=7#how", "2026")).toBe("https://example.test/app/?seed=7&year=2026#how");
  });

  it("replaces a year that is already there", () => {
    expect(withEra("https://example.test/?year=2013", "2026")).toBe("https://example.test/?year=2026");
  });
});

describe("readEraFromAddress", () => {
  it("names no era where there is no page address to read", () => {
    expect(readEraFromAddress()).toBeNull();
  });
});

describe("CANVAS_PALETTES", () => {
  it("gives both eras a ramp of the same length, so a boarding group maps to the same position in each", () => {
    expect(CANVAS_PALETTES["2026"].rampStops).toHaveLength(CANVAS_PALETTES["2013"].rampStops.length);
  });
});
