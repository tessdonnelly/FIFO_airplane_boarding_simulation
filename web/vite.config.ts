import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // Root-relative asset URLs. A non-root base bakes a path prefix into every
  // built asset URL, which breaks when Forma serves the build from a space root.
  base: "/",
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    // The parity tests run thousands of simulations per case.
    testTimeout: 300_000,
  },
});
