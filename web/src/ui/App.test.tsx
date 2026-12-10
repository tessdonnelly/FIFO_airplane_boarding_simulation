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
});
