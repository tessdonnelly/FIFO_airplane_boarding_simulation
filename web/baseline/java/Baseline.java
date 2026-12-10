import java.io.FileWriter;
import java.io.IOException;
import java.util.Arrays;
import java.util.Locale;

/**
 * Measures the 2013 simulation's boarding times so the TypeScript port can be
 * checked against them. The run sequence mirrors TestMain and SensitivityTest.
 *
 * Usage: java Baseline <runsPerCell> <outFile.json>
 */
public class Baseline {
	static final int TICK_CAP = 200000; // the 2013 loop has no cap; stop a stuck plane from hanging the harness

	enum Variant { DEFAULT, BUSINESS, FAMILY, NO_BAGS, NO_BAGS_FIRST }

	/** Returns ticks until everyone is seated, or -1 when the cap was hit. */
	static int runOnce(int method, Variant variant) {
		BoardingMethod b = new BoardingMethod(method);
		Plane plane = new Plane(b.getPassengers(), b);
		if (variant == Variant.BUSINESS) plane.arrangeBusinessGroups();
		else if (variant == Variant.FAMILY) plane.arrangeFamilyGroups();
		else plane.arrangeGroups();
		if (variant != Variant.NO_BAGS) plane.getBags();
		if (variant == Variant.NO_BAGS_FIRST) plane.pullNoBagsUp();
		int ticks = 0;
		while (!plane.isBoarded()) {
			plane.iterate();
			ticks++;
			if (ticks >= TICK_CAP) return -1;
		}
		return ticks;
	}

	static String cell(int method, Variant variant, int runs) {
		int[] ticks = new int[runs];
		int capped = 0;
		int done = 0;
		for (int i = 0; i < runs; i++) {
			int t = runOnce(method, variant);
			if (t < 0) capped++;
			else ticks[done++] = t;
		}
		int[] ok = Arrays.copyOf(ticks, done);
		Arrays.sort(ok);
		double sum = 0;
		for (int t : ok) sum += t;
		double mean = sum / done;
		double sq = 0;
		for (int t : ok) sq += (t - mean) * (t - mean);
		double sd = Math.sqrt(sq / (done - 1));
		// Locale.ROOT keeps the decimal point a period; a decimal-comma locale would write invalid JSON.
		return String.format(Locale.ROOT,
			"{\"method\":%d,\"variant\":\"%s\",\"runs\":%d,\"capped\":%d,\"meanTicks\":%.4f,\"sdTicks\":%.4f,"
				+ "\"p05\":%d,\"p50\":%d,\"p95\":%d}",
			method, variant, done, capped, mean, sd,
			ok[(int) (done * 0.05)], ok[done / 2], ok[(int) (done * 0.95)]);
	}

	public static void main(String[] args) throws IOException {
		int runs = Integer.parseInt(args[0]);
		StringBuilder out = new StringBuilder("{\"runsPerCell\":" + runs + ",\"cells\":[\n");
		boolean first = true;
		for (int m = 0; m <= 18; m++) {
			// the default variant for every strategy; the sensitivity variants for the ones the 2013 tests used
			Variant[] variants = (m == 0 || m == 1 || m == 4)
				? Variant.values() : new Variant[] { Variant.DEFAULT };
			for (Variant v : variants) {
				String row = cell(m, v, runs);
				System.err.println(row);
				out.append(first ? "" : ",\n").append(row);
				first = false;
			}
		}
		out.append("\n]}\n");
		try (FileWriter w = new FileWriter(args[1])) {
			w.write(out.toString());
		}
	}
}
