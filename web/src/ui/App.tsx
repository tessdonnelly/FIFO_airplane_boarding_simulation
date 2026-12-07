import { useState } from "react";
import { RunMany } from "./RunMany";
import { WatchRun } from "./WatchRun";

type Tab = "watch" | "many";

export function App() {
  const [tab, setTab] = useState<Tab>("watch");

  return (
    <main className="app">
      <header>
        <h1>Airplane Boarding Simulation</h1>
        <p>
          A senior design project from 2013, rebuilt for the browser. 150 passengers, 26 rows, carry-on bags and
          travel groups. Watch one boarding, or compare how fast each method fills the plane.
        </p>
      </header>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "watch"} onClick={() => setTab("watch")}>
          Watch One Run
        </button>
        <button type="button" role="tab" aria-selected={tab === "many"} onClick={() => setTab("many")}>
          Compare Methods
        </button>
      </div>

      {/* Both stay mounted so switching tabs keeps a half-watched run and the last results. */}
      <div hidden={tab !== "watch"}>
        <WatchRun />
      </div>
      <div hidden={tab !== "many"}>
        <RunMany />
      </div>
    </main>
  );
}
