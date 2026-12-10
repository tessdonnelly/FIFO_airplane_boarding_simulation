import { useRef, useState } from "react";
import { clampSeed, MAX_SEED } from "../sim/rng";
import { runOnce } from "../sim/run";
import { getStrategy, STRATEGIES_IN_DISPLAY_ORDER, STRATEGY_GROUPS } from "../sim/strategies";

interface Result {
  id: number;
  label: string;
  runs: number;
  meanMinutes: number;
  sdMinutes: number;
}

interface Progress {
  done: number;
  total: number;
}

/** The 2013 report averaged 3000 boardings per method. */
const DEFAULT_RUNS = 3000;
const MAX_RUNS = 20_000;
/** Runs between pauses that let the page repaint and the Stop button respond. */
const RUNS_PER_SLICE = 20;

const nextSlice = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** One tick is treated as one second, as the 2013 code did when it reported minutes. */
const toMinutes = (ticks: number) => ticks / 60;

export function RunMany() {
  // Starts on the methods the 2013 report compared; the other variants are opt-in.
  const [selected, setSelected] = useState<Set<number>>(() => new Set(STRATEGY_GROUPS[0]?.ids));
  const [runs, setRuns] = useState(DEFAULT_RUNS);
  const [baseSeed, setBaseSeed] = useState(1);
  const [results, setResults] = useState<Result[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [runInfo, setRunInfo] = useState<{ runs: number; baseSeed: number } | null>(null);
  const cancelRef = useRef(false);

  const running = progress !== null;
  const ranked = [...results].sort((a, b) => a.meanMinutes - b.meanMinutes);
  const slowest = ranked.length > 0 ? Math.max(...ranked.map((r) => r.meanMinutes)) : 1;

  const toggle = (id: number) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const start = async () => {
    const chosen = STRATEGIES_IN_DISPLAY_ORDER.filter((s) => selected.has(s.id));
    const total = chosen.length * runs;
    cancelRef.current = false;
    setResults([]);
    setRunInfo({ runs, baseSeed });
    setProgress({ done: 0, total });

    let done = 0;
    for (const strategy of chosen) {
      const minutes: number[] = [];
      for (let i = 0; i < runs; i++) {
        minutes.push(toMinutes(runOnce({ strategyId: strategy.id, seed: baseSeed + i })));
        done++;
        if (done % RUNS_PER_SLICE === 0) {
          setProgress({ done, total });
          await nextSlice();
          if (cancelRef.current) {
            setProgress(null);
            return;
          }
        }
      }
      const mean = minutes.reduce((a, b) => a + b, 0) / runs;
      const variance = minutes.length > 1 ? minutes.reduce((a, m) => a + (m - mean) ** 2, 0) / (runs - 1) : 0;
      setResults((current) => [
        ...current,
        { id: strategy.id, label: strategy.label, runs, meanMinutes: mean, sdMinutes: Math.sqrt(variance) },
      ]);
    }
    setProgress(null);
  };

  return (
    <section className="many">
      {/* The action and its settings come first so Run is never below the fold; the long method list follows. */}
      <div className="controls">
        <div className="field-row">
          <label>
            Runs per method
            <input
              type="number"
              min={1}
              max={MAX_RUNS}
              value={runs}
              disabled={running}
              onChange={(e) => setRuns(Math.min(MAX_RUNS, Math.max(1, Math.trunc(Number(e.target.value)) || 1)))}
            />
          </label>
          <label>
            Starting seed
            <input
              type="number"
              min={0}
              max={MAX_SEED}
              value={baseSeed}
              disabled={running}
              onChange={(e) => setBaseSeed(clampSeed(Number(e.target.value)))}
            />
          </label>
        </div>
        <p className="hint">
          Boarding 1 uses this seed, boarding 2 uses the next, and so on. Same seed, same results.
        </p>

        <div className="buttons">
          {running ? (
            <button type="button" onClick={() => (cancelRef.current = true)}>
              Stop
            </button>
          ) : (
            <button type="button" className="primary" onClick={start} disabled={selected.size === 0}>
              Run
            </button>
          )}
        </div>
        {progress ? (
          <>
            <progress value={progress.done} max={progress.total} aria-label="Simulation progress" />
            <p className="hint">
              {progress.done.toLocaleString()} of {progress.total.toLocaleString()} boardings
            </p>
          </>
        ) : null}

        <fieldset disabled={running}>
          <legend>Boarding methods</legend>
          <div className="buttons">
            <button type="button" onClick={() => setSelected(new Set(STRATEGIES_IN_DISPLAY_ORDER.map((s) => s.id)))}>
              Select All
            </button>
            <button type="button" onClick={() => setSelected(new Set())}>
              Clear
            </button>
          </div>
          <div className="method-list">
            {STRATEGY_GROUPS.map((group) => (
              <div key={group.title} className="method-group">
                <div className="method-group-title">{group.title}</div>
                {group.ids.map((id) => (
                  <label key={id} className="check">
                    <input type="checkbox" checked={selected.has(id)} onChange={() => toggle(id)} />
                    {getStrategy(id).label}
                  </label>
                ))}
              </div>
            ))}
          </div>
        </fieldset>

        <p className="hint">
          The 2013 report averaged 3,000 boardings per method, which takes roughly 15 seconds per method on a
          recent laptop. A hundred runs is quick but too rough to separate methods that are within a minute
          of each other.
        </p>
      </div>

      <div className="results">
        {ranked.length === 0 ? (
          <p className="empty">Pick methods and press Run to compare average boarding times.</p>
        ) : (
          <>
            {runInfo ? (
              <p className="hint">
                {runInfo.runs.toLocaleString()} boardings per method, seeds {runInfo.baseSeed} to{" "}
                {runInfo.baseSeed + runInfo.runs - 1}.
              </p>
            ) : null}
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Boarding method</th>
                  <th>Average</th>
                  <th>Std dev</th>
                  <th aria-label="Average, as a bar" />
                </tr>
              </thead>
              <tbody>
                {ranked.map((r, i) => (
                  <tr key={r.id}>
                    <td>{i + 1}</td>
                    <td>{r.label}</td>
                    <td>{r.meanMinutes.toFixed(2)} min</td>
                    <td>{r.sdMinutes.toFixed(2)}</td>
                    <td className="bar-cell">
                      <span className="bar" style={{ width: `${(r.meanMinutes / slowest) * 100}%` }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </section>
  );
}
