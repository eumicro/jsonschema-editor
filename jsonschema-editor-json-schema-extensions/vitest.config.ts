import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      thresholds: {
        statements: 50,
        branches: 55,
        functions: 55,
        lines: 50,
      },
    },
  },
});
