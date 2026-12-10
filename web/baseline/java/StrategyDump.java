import java.io.FileWriter;
import java.io.IOException;
import java.lang.reflect.Method;
import java.util.Locale;

/**
 * For each boarding strategy, measures where every seat lands in the boarding
 * order (before the priority/disabled/military pulls), averaged over many runs.
 * The TypeScript port must reproduce these per-seat averages, which captures
 * the group structure AND the order bias inside each group.
 *
 * Usage: java StrategyDump <runsPerStrategy> <outFile.json>
 */
public class StrategyDump {
	static final String[] NAMES = {
		"backToFront", "random", "outideIn", "altOutsideIn", "modOutsideInSmall", "modOutsideInBig",
		"blocksBTFBig", "blocksBTFSmall", "blocksAltBig", "blocksAltSmall", "reversePyramid",
		"modRevPyrBig", "modRevPyrSmall", "steffen13", "steffen25", "steffen13Alt", "steffen25Alt",
		"Steffen7Groups", "modOutsideIn19"
	};
	static final int FIRST_CLASS = 12;
	static final int SEATS = 150;

	public static void main(String[] args) throws Exception {
		int runs = Integer.parseInt(args[0]);
		StringBuilder out = new StringBuilder("{\"runsPerStrategy\":" + runs + ",\"strategies\":[\n");
		for (int m = 0; m < NAMES.length; m++) {
			Method strategy = BoardingMethod.class.getDeclaredMethod(NAMES[m]);
			strategy.setAccessible(true);
			double[] sum = new double[26 * 7];
			double[] sumSq = new double[26 * 7];
			int problems = 0;
			for (int run = 0; run < runs; run++) {
				BoardingMethod b = new BoardingMethod(1); // any id; its queue is discarded below
				b.passengers = new Passenger[SEATS];
				b.arrangeFirstClass();
				strategy.invoke(b);
				boolean[] seen = new boolean[26 * 7];
				for (int i = FIRST_CLASS; i < SEATS; i++) {
					Passenger p = b.passengers[i];
					if (p == null) { problems++; continue; }
					int key = p.seat[0][0] * 7 + p.seat[0][1];
					if (seen[key]) problems++;
					seen[key] = true;
					int rank = i - FIRST_CLASS;
					sum[key] += rank;
					sumSq[key] += (double) rank * rank;
				}
			}
			out.append(m == 0 ? "" : ",\n").append("{\"method\":").append(m)
				.append(",\"name\":\"").append(NAMES[m]).append("\",\"problems\":").append(problems)
				.append(",\"seats\":[");
			boolean first = true;
			for (int key = 0; key < sum.length; key++) {
				if (sum[key] == 0) continue; // seat never used in the economy order
				double mean = sum[key] / runs;
				double var = sumSq[key] / runs - mean * mean;
				// Locale.ROOT keeps the decimal point a period; a decimal comma would add elements to the tuple.
				out.append(first ? "" : ",").append(String.format(Locale.ROOT,
					"[%d,%d,%.4f,%.4f]", key / 7, key % 7, mean, Math.sqrt(Math.max(var, 0))));
				first = false;
			}
			out.append("]}");
			System.err.println(NAMES[m] + " problems=" + problems);
		}
		out.append("\n]}\n");
		try (FileWriter w = new FileWriter(args[1])) {
			w.write(out.toString());
		}
	}
}
