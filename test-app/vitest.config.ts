import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // The e2e test runs a full production webpack build.
    testTimeout: 200_000,
    hookTimeout: 200_000,
  },
});
