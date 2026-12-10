import { type KeyboardEvent, type MouseEvent, useCallback, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { About } from "./About";
import { type Era, EraContext, readEraFromAddress, writeEraToAddress } from "./era";
import { revealFrom } from "./eraTransition";
import { PlaneIcon } from "./PlaneIcon";
import { RunMany } from "./RunMany";
import { WatchRun } from "./WatchRun";
import { YearGate } from "./YearGate";

const TABS = [
  { id: "watch", label: "Watch One Run" },
  { id: "many", label: "Compare Methods" },
  { id: "about", label: "About the Model" },
] as const;

type Tab = (typeof TABS)[number]["id"];

const tabId = (tab: Tab) => `tab-${tab}`;
const panelId = (tab: Tab) => `panel-${tab}`;

export function App() {
  const [tab, setTab] = useState<Tab>("watch");
  // null until a year is picked: the address names none, so the opening question is showing.
  const [era, setEra] = useState<Era | null>(readEraFromAddress);
  const shownEra: Era = era ?? "2013";
  const otherEra: Era = shownEra === "2013" ? "2026" : "2013";

  // The stylesheet keys each era's look off this attribute. A layout effect, so it lands before the first paint.
  useLayoutEffect(() => {
    document.documentElement.dataset.era = shownEra;
  }, [shownEra]);

  const boardEra = useCallback(
    (next: Era) => {
      writeEraToAddress(next);
      // Synchronous, so the page is no longer inert by the time focus moves into it.
      flushSync(() => setEra(next));
      window.scrollTo({ top: 0 });
      document.getElementById(tabId(tab))?.focus();
    },
    [tab],
  );

  const jumpEra = (event: MouseEvent<HTMLButtonElement>) => {
    writeEraToAddress(otherEra);
    revealFrom(event.currentTarget, () => setEra(otherEra));
  };

  // Every tab change starts at the top: the About link is in the footer, so staying put would land mid-page.
  const openTab = (next: Tab) => {
    setTab(next);
    window.scrollTo({ top: 0 });
  };

  /** For controls outside the tab row: the control that was pressed is about to be hidden, so focus moves to the tab. */
  const openTabAndFocus = (next: Tab) => {
    openTab(next);
    document.getElementById(tabId(next))?.focus();
  };

  // The ARIA tabs pattern: arrow keys, Home and End move between tabs; Tab itself leaves the row.
  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = TABS.findIndex((t) => t.id === tab);
    const last = TABS.length - 1;
    let target = -1;
    if (event.key === "ArrowRight") target = current === last ? 0 : current + 1;
    else if (event.key === "ArrowLeft") target = current === 0 ? last : current - 1;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = last;
    const next = TABS[target];
    if (!next) return;
    event.preventDefault();
    openTabAndFocus(next.id);
  };

  return (
    <EraContext value={shownEra}>
      {era === null ? <YearGate onChoose={boardEra} /> : null}

      <main className="app" inert={era === null}>
        <header className="top">
          <div className="title-row">
            <h1>Airplane Boarding Simulation</h1>
            <button type="button" className={`era-jump to-${otherEra}`} onClick={jumpEra}>
              <PlaneIcon />
              {otherEra === "2026" ? "Jump to 2026" : "Back to 2013"}
            </button>
          </div>
          <div className="tabs" role="tablist" aria-label="Views" onKeyDown={onTabKeyDown}>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={tabId(t.id)}
                aria-selected={tab === t.id}
                aria-controls={panelId(t.id)}
                // Roving focus: only the selected tab is in the Tab order.
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => openTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        {/* All stay mounted so switching tabs keeps a half-watched run and the last results. */}
        <div role="tabpanel" id={panelId("watch")} aria-labelledby={tabId("watch")} hidden={tab !== "watch"}>
          <WatchRun />
        </div>
        <div role="tabpanel" id={panelId("many")} aria-labelledby={tabId("many")} hidden={tab !== "many"}>
          <RunMany />
        </div>
        <div role="tabpanel" id={panelId("about")} aria-labelledby={tabId("about")} hidden={tab !== "about"}>
          <About onOpenTab={openTabAndFocus} />
        </div>

        {/* Below the working area so the simulation, not the intro, is what fits on a short screen. */}
        {tab !== "about" ? (
          <footer className="footer-link">
            <button type="button" className="link-button" onClick={() => openTabAndFocus("about")}>
              About this project
            </button>{" "}
            Where it came from, who built it and how the model works.
          </footer>
        ) : null}
      </main>
    </EraContext>
  );
}
