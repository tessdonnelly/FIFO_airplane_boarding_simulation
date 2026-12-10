import { A320, type Cabin, CABINS, economySeats, findCabin, firstClassSeats, seatCount } from "../sim/cabin";

interface PlanePickerProps {
  value: Cabin;
  onChange: (cabin: Cabin) => void;
  disabled?: boolean;
}

/** Chooses the plane. Shown only in 2026: the 2013 site always boards the A320 the model was built for. */
export function PlanePicker({ value, onChange, disabled }: PlanePickerProps) {
  return (
    <div className="scenario">
      <label>
        <span>
          Plane <span className="tag">New in 2026</span>
        </span>
        <select
          value={value.id}
          disabled={disabled}
          onChange={(e) => {
            const next = findCabin(e.target.value);
            if (next) onChange(next);
          }}
        >
          {CABINS.map((cabin) => (
            <option key={cabin.id} value={cabin.id}>
              {`${cabin.label} (${seatCount(cabin)} seats)${cabin === A320 ? ", the 2013 model" : ""}`}
            </option>
          ))}
        </select>
      </label>
      <p className="hint">
        {firstClassSeats(value)} first class and {economySeats(value)} economy in {value.rows} rows. {value.source}
        {value === A320
          ? ""
          : " Bin space and boarding methods are scaled from the A320, which is an assumption."}
      </p>
    </div>
  );
}
