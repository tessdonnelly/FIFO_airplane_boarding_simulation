import { findScenario, type ScenarioId, SCENARIOS } from "../sim/scenarios";

interface ScenarioPickerProps {
  value: ScenarioId;
  onChange: (id: ScenarioId) => void;
  disabled?: boolean;
}

/** Chooses who is on the flight. Shown only in 2026: the 2013 site always runs the typical flight. */
export function ScenarioPicker({ value, onChange, disabled }: ScenarioPickerProps) {
  return (
    <div className="scenario">
      <label>
        <span>
          Passengers <span className="tag">New in 2026</span>
        </span>
        <select
          value={value}
          disabled={disabled}
          onChange={(e) => {
            const next = findScenario(e.target.value);
            if (next) onChange(next.id);
          }}
        >
          {SCENARIOS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <p className="hint">{findScenario(value)?.detail}</p>
    </div>
  );
}
