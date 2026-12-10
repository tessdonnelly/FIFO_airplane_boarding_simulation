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
- The 2013 report is a second check. The zone diagrams for four methods (Figures 2.2, 2.3, 3.2, 3.3) match the port seat for seat, and the Java's average times match Tables 4.1 to 4.3 (most within 2 standard errors).

## Method names in the report

| Report name | Id | Report time (min) |
| --- | --- | --- |
| Back to Front | 0 | 36.85 |
| Random | 1 | 29.39 |
| Reverse Pyramid | 10 | 29.20 |
| Modified Reverse Pyramid | 11 | 30.79 |
| Blocks (Alternating) | 8 | 31.70 |
| Blocks (Back to Front) | 6 | 31.66 |
| Outside-In, 4 / 7 / 13 / 19 / 25 zones | 2 / 3 / 5 / 18 / 4 | 28.13 / 27.99 / 27.57 / 27.07 / 26.90 |
| Modified Steffen, 13 zones | 15 | 27.90 |

Ids 7, 9, 12, 13, 14, 16 and 17 are variants not in the report. The report's own Appendix A.1.6 gives the step delay mean as 2.40 while the code uses 2.04. At 2.40 every average rises by 1.6 to 2.1 minutes, and only 2.04 matches the published tables, so the port keeps 2.04.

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
