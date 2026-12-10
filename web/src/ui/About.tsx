interface AboutProps {
  onOpenTab: (tab: "watch" | "many") => void;
}

// Files in web/public, served from the site root.
const POSTER_PDF = `${import.meta.env.BASE_URL}ESE5451_Poster_Team_10.pdf`;
const POSTER_PREVIEW = `${import.meta.env.BASE_URL}poster-preview.png`;

/** The page's headings, in order, for the jump menu. */
const SECTIONS = [
  { id: "origin", label: "Where it came from" },
  { id: "why", label: "Why it was built" },
  { id: "how", label: "How the model works" },
  { id: "findings", label: "What the 2013 team found" },
  { id: "version", label: "About this version" },
] as const;

const AT_A_GLANCE = [
  { label: "Passengers", value: "150" },
  { label: "Rows", value: "26" },
  { label: "Methods compared", value: "8" },
  { label: "Boardings per method", value: "3,000" },
] as const;

interface ReportResult {
  method: string;
  minutes: number;
  tag?: "Recommended" | "Baseline";
  note?: string;
}

/**
 * Report averages over 3,000 boardings each, fastest first. All are from Table 4.1 except
 * Outside-In 7 zones, which the report only gives in its sensitivity tables.
 */
const REPORT_RESULTS: readonly ReportResult[] = [
  { method: "Modified Steffen, 13 zones", minutes: 27.9 },
  {
    method: "Outside-In, 7 zones",
    minutes: 27.99,
    tag: "Recommended",
    note: "Fast, and holds up when the passenger mix changes",
  },
  { method: "Outside-In, 4 zones", minutes: 28.13 },
  { method: "Reverse Pyramid", minutes: 29.2, note: "Not significantly faster than Random (p = 0.11)" },
  { method: "Random", minutes: 29.39, tag: "Baseline", note: "The no-action alternative every method is compared with" },
  { method: "Modified Reverse Pyramid", minutes: 30.79 },
  { method: "Blocks (Back to Front)", minutes: 31.66 },
  { method: "Blocks (Alternating)", minutes: 31.7 },
  { method: "Back to Front", minutes: 36.85, note: "Slowest, though often assumed to be the fastest" },
];

const SLOWEST_MINUTES = Math.max(...REPORT_RESULTS.map((r) => r.minutes));

export function About({ onOpenTab }: AboutProps) {
  return (
    <article className="guide">
      <nav className="guide-nav" aria-label="On this page">
        <span>Jump to</span>
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`}>
            {s.label}
          </a>
        ))}
      </nav>

      <section>
        <h2>What this is</h2>
        <p>
          A simulation of passengers boarding a single-aisle airplane, used to answer one question: which boarding
          method fills the plane fastest? Pick a method, and the model boards 150 simulated passengers, one
          second at a time, and reports how long it took. Run it thousands of times and the averages show which
          methods are actually faster.
        </p>
        <dl className="counters facts">
          {AT_A_GLANCE.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
        <p className="guide-actions">
          <button type="button" onClick={() => onOpenTab("watch")}>
            Watch one boarding
          </button>
          <button type="button" onClick={() => onOpenTab("many")}>
            Compare the methods
          </button>
        </p>

        <figure className="guide-poster">
          <a href={POSTER_PDF} target="_blank" rel="noreferrer">
            <img
              src={POSTER_PREVIEW}
              width={1600}
              height={1200}
              alt="The 2013 FIFO poster from Penn Engineering: problem overview, system and input-output diagrams, a bar chart of average boarding times by method, and zone layouts, histograms and sensitivity tables for the Outside-In and Modified Steffen methods."
            />
          </a>
          <figcaption className="hint">
            The team's 2013 Demo Day poster. Select it to open the full-size PDF. Its averages differ slightly from
            the final report's (Back to Front is 36.67 on the poster and 36.85 in the report); the numbers below
            use the final report.
          </figcaption>
        </figure>
      </section>

      <section id="origin">
        <h2>Where it came from</h2>
        <p>
          It was built in 2013 as a systems engineering senior design project at the University of Pennsylvania by
          Tess Donnelly, Stefania Halac, Rachel Resek and Brittany Wohler.
        </p>
        <p>
          The team first built a small skeleton model in Matlab to check that the idea was workable, then wrote the
          full model in Java with an animated applet to show it running. That applet no longer runs in modern
          browsers, so in December 2026 Tess ported the model to TypeScript to run here.
        </p>
      </section>

      <section id="why">
        <h2>Why it was built</h2>
        <dl className="counters facts two">
          <div>
            <dt>Cost of each minute at the gate</dt>
            <dd>$30 to $75</dd>
          </div>
          <div>
            <dt>Passengers boarded per minute, 1970 to 2000</dt>
            <dd>20 down to 9</dd>
          </div>
        </dl>
        <p>
          A plane on the ground is not earning money. The report cites an estimated $30 to $75 lost for every
          minute a plane sits at the gate, and boarding is the biggest single cause of departure delay. It also
          cites average boarding speed falling from about 20 passengers a minute in 1970 to about nine in 2000.
        </p>
        <p>
          Earlier research tended to ignore the things that make real boarding messy: families boarding together,
          carry-on bags, first class, and passengers who board early for priority, disability or military status.
          The goal was a model realistic enough that an airline would trust its answer. The passenger mix and
          bag counts came from data supplied by American Airlines, and the walking and stowing times came from
          published research.
        </p>
      </section>

      <section id="how">
        <h2>How the model works</h2>

        <div className="guide-cards two">
          <div className="guide-card">
            <h3>The plane</h3>
            <p>
              An Airbus A320-style cabin: 150 seats in 26 rows, with three seats on each side of a single aisle.
              The first three rows are first class with four seats each, then 23 economy rows of six. The plane is
              a grid of cells. Some are seats, and the cells down the middle are the aisle. A cell holds one
              passenger at a time.
            </p>
          </div>
          <div className="guide-card">
            <h3>The passengers</h3>
            <p>
              Each boarding starts by generating who is on the plane. Travel groups of one to six sit together and
              board together, and each group gets carry-on bags according to its size. First class goes first,
              then passengers with priority, disability or military status. Everyone else follows the chosen
              method: it splits the seats into groups, and passengers within a group arrive in random order.
            </p>
          </div>
        </div>

        <h3>One tick</h3>
        <p>
          Time moves in ticks, and one tick stands for one second. On every tick the model walks the rows from the
          back of the plane to the front, and for each aisle cell it asks:
        </p>
        <ol className="guide-steps">
          <li>Is anyone standing here? If not, move on.</li>
          <li>
            Is this passenger at their own row? If so, they first stow their bag if they have one, then step into
            their seat.
          </li>
          <li>
            If someone is already sitting between them and their seat, those people have to step out into the
            aisle, let the passenger through, and sit back down.
          </li>
          <li>
            If it is not their row yet, they move forward one row, but only if the cell ahead is free. Each step
            is followed by a short random pause, about two seconds on average.
          </li>
          <li>When the door cell at the front is free, the next passenger in line boards.</li>
        </ol>
        <p>The plane is done when all 150 passengers are seated. The number of ticks is the boarding time.</p>

        <h3>What slows boarding down</h3>
        <div className="guide-cards">
          <div className="guide-card">
            <h3>
              <i className="dot out" />
              Seat interference
            </h3>
            <p>
              A passenger is already seated in the row and has to get up to let another into an inside seat. These
              are the red dots in the animation.
            </p>
          </div>
          <div className="guide-card">
            <h3>
              <i className="dot walking" />
              Aisle movement
            </h3>
            <p>
              The time it takes to walk forward, and the queue of black dots that forms when someone ahead is not
              moving.
            </p>
          </div>
          <div className="guide-card">
            <h3>
              <i className="dot bag" />
              Loading luggage
            </h3>
            <p>
              A passenger stopped to stow a bag, drawn with a white center, blocks everyone behind them from
              reaching their rows.
            </p>
          </div>
        </div>
        <p>
          Bags are the biggest of the three. The report found that removing carry-ons from the boarding process cut
          every method's time by more than 10 minutes. That is why the best methods are not the ones that fill the
          plane in tidy order but the ones that spread out the people boarding at the same moment, so many
          passengers can stow at once.
        </p>

        <h3>From one boarding to an answer</h3>
        <p>
          A single boarding is random: a different mix of groups and bags gives a different time. So the model
          runs many boardings of the same method and averages them. The 2013 report averaged 3,000 per method.
          The team described the model as a Markov chain, where the state of the plane at one second determines
          its state at the next.
        </p>
      </section>

      <section id="findings">
        <h2>What the 2013 team found</h2>
        <p>Average boarding time by method in the 2013 report, 3,000 simulated boardings each, fastest first:</p>
        <table className="guide-table">
          <thead>
            <tr>
              <th>Boarding method</th>
              <th>Average</th>
              <th aria-label="Average, as a bar" />
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {REPORT_RESULTS.map((r) => (
              <tr key={r.method} className={r.tag === "Recommended" ? "is-recommended" : undefined}>
                <td>
                  {r.method}
                  {r.tag ? <span className="tag">{r.tag}</span> : null}
                </td>
                <td>{r.minutes.toFixed(2)} min</td>
                <td className="bar-cell">
                  <span
                    className="bar"
                    style={{ width: `${(r.minutes / SLOWEST_MINUTES) * 100}%` }}
                    title={`${r.method}: ${r.minutes.toFixed(2)} min`}
                  />
                </td>
                <td className="guide-note">{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">
          Outside-In, 7 zones comes from the report's sensitivity analysis. The other averages are from its main
          results table.
        </p>
        <p>
          The team tested each method against Random with a two-sample t-test. Outside-In and Modified Steffen
          were clearly faster. Reverse Pyramid was not, and the block methods and Back to Front were slower than
          doing nothing at all.
        </p>
        <div className="guide-callout">
          <div className="legend-title">The recommendation</div>
          <p>
            <strong>Outside-In with 7 zones</strong>, because it is passenger friendly and easy to implement. The
            fastest setup was Modified Steffen with 25 zones, but 25 boarding zones is not realistic for most
            airlines. Airlines with many family travelers could use Modified Steffen with 13 zones, which responds
            well when families are common.
          </p>
          <p>
            The team estimated the recommendation would save an airline between $24.4 million and $60.9 million a
            year, based on American Airlines' 2012 domestic flights and the $30 to $75 per minute figure. Those
            savings are the report's estimate, not something this page can check.
          </p>
        </div>
      </section>

      <section id="version">
        <h2>About this version</h2>
        <p>
          This is a faithful port, quirks included. The 2013 Java was never run with a fixed random seed, so it
          could not be replayed line for line. Instead, the port was checked statistically against the original
          Java, and the Java's averages were checked against the report's tables, where most agree within about two
          standard errors. Where the 2013 model has odd behavior, such as a blocked passenger still advancing, the
          port keeps it and marks it in the code.
        </p>
        <div className="guide-cards two">
          <div className="guide-card">
            <h3>New: replayable runs</h3>
            <p>Every run takes a seed, so any boarding can be replayed exactly.</p>
          </div>
          <div className="guide-card">
            <h3>New: runs in your browser</h3>
            <p>You can watch and compare methods without installing anything.</p>
          </div>
        </div>
        <p>
          One difference to know about: the report's appendix gives the average step delay as 2.40 seconds, but the
          code uses 2.04, and only 2.04 reproduces the report's published tables. This version keeps 2.04.
        </p>
        <p className="hint">
          Sources: the 2013 final project report, the Demo Day poster and presentation. Code and notes:{" "}
          <a href="https://github.com/tessdonnelly/FIFO_airplane_boarding_simulation">
            github.com/tessdonnelly/FIFO_airplane_boarding_simulation
          </a>
          .
        </p>
      </section>
    </article>
  );
}
