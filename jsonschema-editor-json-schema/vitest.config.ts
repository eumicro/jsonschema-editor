import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      thresholds: {
        statements: 65,
        branches: 70,
        functions: 50,
        lines: 65,
      },
    },
  },
});
