# Porting the 2013 simulation to TypeScript

Notes for reading the port next to the Java. Run it with `npm install && npm run dev` from `web/`.

## Where each Java class went

| Java (2013) | TypeScript | Notes |
| --- | --- | --- |
| `Passenger.java` | `src/sim/passenger.ts` | `in`/`out` became `movingIn`/`movingOut`; `position[0][0..1]` became `row`/`col` |
| `Position.java` | `src/sim/position.ts` | Unused `row`, `col`, `seat`, `aisle` fields dropped |
| `Plane.java` | `src/sim/plane.ts` | Same tick order. Dead code not ported: `passSits`, `firstClassPassengers`, `displayPositions` |
| `Plane.arrange*Groups` (3 copies) | `Plane.arrangeGroups(mix)` | Proven identical except for six thresholds |
| `BoardingMethod.java` (4,176 lines) | `strategies.ts` (data) + `boardingQueue.ts` (one sampler) | Each strategy is a list of groups |
| `PlaneEngine.java`, applets | `src/ui/*` | Canvas seat map, same colors |
| `new Random()` per call | one injected `Rng` (`rng.ts`) | Seeded, so a run can be replayed |

## How it was checked

The Java cannot be replayed exactly (it never set a seed), so the port is checked statistically.

- `baseline/java/Baseline.java` runs the original code and records boarding times. `parity.test.ts` compares the port to it for all 19 methods plus the business, family and no-bag variants.
- `baseline/java/StrategyDump.java` records where each seat lands in the boarding order. `strategies.test.ts` compares that per seat, which also catches ordering bias inside a group.
- Negative controls (deliberately breaking the port): a uniform seat pick failed exactly the three pyramid methods; a 0.36 tick change to walking speed failed at z of about 17.

## Quirks of the 2013 model kept on purpose

Each is marked `faithful to 2013:` in `plane.ts` or `boardingQueue.ts`.

1. A blocked move still advances the passenger's coordinates, so two dots can share a cell. The original Java does this in every run.
2. In `passMovesRowOut` the left side tests column `col - 1` but moves to `col + 1`. Changing it did not move the averages detectably, so the parity tests cannot tell whether the port reproduces that line. It was copied by reading.
3. The bag counter goes up every time a bag carrier is looked at, even while blocked.
4. The plus and minus 5 bag-time adjustments can apply many times.
5. `nextInt(1001)` against a top threshold of 1000: a roll of exactly 1000 matches nothing, so priority and military counts fall back to 0.

## TypeScript ideas to own

- **Types are erased.** `: number` is checked by the compiler and gone at runtime.
- **There is no `int`.** Every number is a float. Java's integer division truncated; here you would need `Math.trunc`.
- **Building a 2D array.** `Array.from({ length: n }, () => new Position())` makes distinct objects. `new Array(n).fill(new Position())` fills every slot with the same one.
- **`T | null` and strict checks.** `noUncheckedIndexedAccess` makes `items[i]` possibly `undefined`, which is why `at()` exists in `util.ts`.
- **Seeded randomness.** Same seed, same run. That is what makes a random simulation testable.
- **Statistical tests.** Compare a mean to a baseline in standard errors, and pick the threshold for the number of comparisons you make.

## Questions to try

1. Why can the order test not see the 12-row versus 11-row weighting in the Steffen methods, while it catches the pyramids?
2. `Array.from` and `.fill(new Position())` look alike. What would the plane do with the second one?
3. Why does `seatedCount` need to go down as well as up?
4. Why is a uniform shuffle the wrong way to build `reversePyramid`'s groups?
