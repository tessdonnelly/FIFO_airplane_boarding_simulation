import { useState } from "react";
import { About } from "./About";
import { RunMany } from "./RunMany";
import { WatchRun } from "./WatchRun";

type Tab = "watch" | "many" | "about";

export function App() {
  const [tab, setTab] = useState<Tab>("watch");

  // Every tab change starts at the top: the About link is in the footer, so staying put would land mid-page.
  const openTab = (next: Tab) => {
    setTab(next);
    window.scrollTo({ top: 0 });
  };

  return (
    <main className="app">
      <header className="top">
        <h1>Airplane Boarding Simulation</h1>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "watch"} onClick={() => openTab("watch")}>
            Watch One Run
          </button>
          <button type="button" role="tab" aria-selected={tab === "many"} onClick={() => openTab("many")}>
            Compare Methods
          </button>
          <button type="button" role="tab" aria-selected={tab === "about"} onClick={() => openTab("about")}>
            About the Model
          </button>
        </div>
      </header>

      {/* Both stay mounted so switching tabs keeps a half-watched run and the last results. */}
      <div hidden={tab !== "watch"}>
        <WatchRun />
      </div>
      <div hidden={tab !== "many"}>
        <RunMany />
      </div>
      <div hidden={tab !== "about"}>
        <About onOpenTab={openTab} />
      </div>

      {/* Below the working area so the simulation, not the intro, is what fits on a short screen. */}
      {tab !== "about" ? (
        <footer className="footer-link">
          <button type="button" className="link-button" onClick={() => openTab("about")}>
            About this project
          </button>{" "}
          Where it came from, who built it and how the model works.
        </footer>
      ) : null}
    </main>
  );
}
