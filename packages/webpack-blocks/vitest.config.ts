import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      // Resolve workspace package from source so tests don't need a dist build.
      "@build-toolkit/env": resolve(
        __dirname,
        "node_modules/@build-toolkit/env/src/index.ts",
      ),
    },
  },
  test: {
    environment: "node",
  },
});
