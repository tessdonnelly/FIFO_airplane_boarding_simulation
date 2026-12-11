import { useCallback, useEffect, useRef, useState } from "react";
import { A320, type Cabin, seatCount } from "../sim/cabin";
import type { Plane } from "../sim/plane";
import { clampSeed, MAX_SEED } from "../sim/rng";
import { createPlane, snapshot, type PlaneSnapshot } from "../sim/run";
import { findScenario, type ScenarioId, TYPICAL_SCENARIO } from "../sim/scenarios";
import { getStrategy, STRATEGY_GROUPS } from "../sim/strategies";
import { useEra } from "./era";
import { OrderLegend, OrderMap } from "./OrderMap";
import { PlanePicker } from "./PlanePicker";
import { ScenarioPicker } from "./ScenarioPicker";
import { SeatMap } from "./SeatMap";

/** The 2013 applets ticked every 500, 200, 50 or 10 ms; these are those speeds and a faster one. */
const SPEEDS = [
  { label: "Slow", ticksPerSecond: 2 },
  { label: "Medium", ticksPerSecond: 10 },
  { label: "Fast", ticksPerSecond: 50 },
  { label: "Very fast", ticksPerSecond: 200 },
  { label: "Instant-ish", ticksPerSecond: 1000 },
] as const;

/** Most ticks one frame will catch up on, so a sleeping tab does not freeze the page when it wakes. */
const MAX_TICKS_PER_FRAME = 2000;

function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000_000);
}

/** One tick is treated as one second, as the 2013 code did when it reported minutes. */
function formatClock(ticks: number): string {
  const minutes = Math.floor(ticks / 60);
  const seconds = ticks % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function WatchRun() {
  const [strategyId, setStrategyId] = useState(0);
  const [seed, setSeed] = useState(randomSeed);
  const [speedIndex, setSpeedIndex] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState<PlaneSnapshot | null>(null);
  const [done, setDone] = useState(false);

  const [scenarioId, setScenarioId] = useState<ScenarioId>("typical");
  const [pickedCabin, setPickedCabin] = useState<Cabin>(A320);
  const era = useEra();
  // The pickers exist only in 2026, so 2013 always runs the plane and flight the 2013 team ran, whatever was
  // picked there.
  const scenario = (era === "2026" ? findScenario(scenarioId) : undefined) ?? TYPICAL_SCENARIO;
  const cabin = era === "2026" ? pickedCabin : A320;
  const seats = seatCount(cabin);

  const planeRef = useRef<Plane | null>(null);
  const ticksPerSecond = SPEEDS[speedIndex]?.ticksPerSecond ?? 50;

  const publish = useCallback((plane: Plane) => {
    setView(snapshot(plane));
    setDone(plane.isBoarded());
  }, []);

  const startOver = useCallback(() => {
    const plane = createPlane({ strategyId, seed, cabin, ...scenario.options });
    planeRef.current = plane;
    setPlaying(false);
    publish(plane);
  }, [strategyId, seed, scenario, cabin, publish]);

  // A new strategy, seed, scenario or plane starts a fresh plane from the first tick.
  useEffect(startOver, [startOver]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    let carry = 0;

    const onFrame = (now: number) => {
      const plane = planeRef.current;
      if (!plane) return;
      carry += ((now - last) / 1000) * ticksPerSecond;
      last = now;
      let steps = Math.min(Math.floor(carry), MAX_TICKS_PER_FRAME);
      carry -= Math.floor(carry);
      while (steps-- > 0 && !plane.isBoarded()) plane.iterate();
      publish(plane);
      if (plane.isBoarded()) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(onFrame);
    };

    frame = requestAnimationFrame(onFrame);
    return () => cancelAnimationFrame(frame);
  }, [playing, ticksPerSecond, publish]);

  const step = () => {
    const plane = planeRef.current;
    if (!plane || plane.isBoarded()) return;
    plane.iterate();
    publish(plane);
  };

  const strategyLabel = getStrategy(strategyId).label;

  return (
    <section className="watch">
      {/* Readout and playback first so they stay in view beside the planes; reference material last. */}
      <div className="controls">
        <dl className="counters">
          <div>
            <dt>Boarded</dt>
            <dd>
              {view?.boarded ?? 0} / {seats}
            </dd>
          </div>
          <div>
            <dt>Seated</dt>
            <dd>
              {view?.seated ?? 0} / {seats}
            </dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{formatClock(view?.time ?? 0)}</dd>
          </div>
        </dl>
        <p className="finished" role="status">
          {done ? "Everyone is seated." : ""}
        </p>

        <div className="buttons">
          <button type="button" className="primary" onClick={() => setPlaying((p) => !p)} disabled={done}>
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" onClick={step} disabled={playing || done}>
            Step
          </button>
          <button type="button" onClick={startOver}>
            Restart
          </button>
        </div>

        {era === "2026" ? (
          <>
            <PlanePicker value={pickedCabin} onChange={setPickedCabin} />
            <ScenarioPicker value={scenarioId} onChange={setScenarioId} />
          </>
        ) : null}

        <label>
          Boarding method
          <select value={strategyId} onChange={(e) => setStrategyId(Number(e.target.value))}>
            {STRATEGY_GROUPS.map((group) => (
              <optgroup key={group.title} label={group.title}>
                {group.ids.map((id) => (
                  <option key={id} value={id}>
                    {getStrategy(id).label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label>
          Speed
          <select value={speedIndex} onChange={(e) => setSpeedIndex(Number(e.target.value))}>
            {SPEEDS.map((s, i) => (
              <option key={s.label} value={i}>
                {s.label} ({s.ticksPerSecond} ticks/s)
              </option>
            ))}
          </select>
        </label>

        <label>
          Seed
          <span className="seed-row">
            <input
              type="number"
              min={0}
              max={MAX_SEED}
              value={seed}
              onChange={(e) => setSeed(clampSeed(Number(e.target.value)))}
            />
            <button type="button" onClick={() => setSeed(randomSeed())}>
              New Random Seed
            </button>
          </span>
        </label>

        <p className="hint">
          The same seed and method always replay the same boarding. The 2013 version could not do that.
        </p>

        <div>
          <div className="legend-title">Boarding</div>
          <ul className="legend">
            <li>
              <i className="dot walking" /> Walking
            </li>
            <li>
              <i className="dot out" /> Stepping out of the row
            </li>
            <li>
              <i className="dot seated" /> Seated
            </li>
            <li>
              <i className="dot bag" /> Carrying a bag
            </li>
          </ul>
        </div>

        <div>
          <div className="legend-title">Boarding plan</div>
          <OrderLegend cabin={cabin} strategyId={strategyId} />
        </div>
      </div>

      {view ? (
        <div className="maps">
          <figure>
            <figcaption>Boarding</figcaption>
            <SeatMap cabin={cabin} snapshot={view} />
          </figure>
          <figure>
            <figcaption title={strategyLabel}>Boarding plan: {strategyLabel}</figcaption>
            <OrderMap cabin={cabin} strategyId={strategyId} snapshot={view} />
          </figure>
        </div>
      ) : null}
    </section>
  );
}
