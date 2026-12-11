import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { STRATEGIES } from "../sim/strategies";
import { App } from "./App";

// Server rendering skips effects and the canvas, so this only proves the tree renders.
describe("App", () => {
  it("renders every tab and every boarding method", () => {
    const html = renderToString(<App />);
    expect(html).toContain("Watch One Run");
    expect(html).toContain("Compare Methods");
    expect(html).toContain("About the Model");
    for (const strategy of STRATEGIES) expect(html).toContain(strategy.label);
  });

  it("asks what year it is, and holds the page inert, when the address names no year", () => {
    const html = renderToString(<App />);
    expect(html).toContain("What year is it?");
    expect(html).toContain("Board 2013");
    expect(html).toContain("Board 2026");
    expect(html).toMatch(/<main class="app" inert=""/);
  });

  it("links each tab to its own panel", () => {
    const html = renderToString(<App />);
    for (const id of ["watch", "many", "about"]) {
      expect(html).toContain(`id="tab-${id}"`);
      expect(html).toContain(`aria-controls="panel-${id}"`);
      expect(html).toContain(`id="panel-${id}"`);
      expect(html).toContain(`aria-labelledby="tab-${id}"`);
    }
    expect(html.match(/role="tabpanel"/g)).toHaveLength(3);
    // Only the selected tab is reachable with the Tab key.
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
  });
});
