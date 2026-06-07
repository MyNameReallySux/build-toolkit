import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import stylistic from "@stylistic/eslint-plugin";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/.turbo/**",
      "**/coverage/**",
      "docs/.astro/**",
      // generated at build time by EnvToWindowPlugin
      "test-app/public/env-config.js",
    ],
  },

  eslint.configs.recommended,
  ...tseslint.configs.recommended,

  // ── Stylistic formatting rules ──────────────────────────────────────────────
  stylistic.configs.customize({
    indent: 2,
    quotes: "double",
    semi: true,
    commaDangle: "always-multiline",
    braceStyle: "1tbs",
    arrowParens: true,
  }),

  {
    rules: {
      // Library code legitimately logs to the console (CLIs, webpack plugins).
      "no-console": "off",
      // Allow intentionally-unused args when prefixed with _
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // `{}`-style empty interfaces are used for recursive JSON-ish types.
      "@typescript-eslint/no-empty-object-type": [
        "error",
        { allowInterfaces: "with-single-extends", allowObjectTypes: "always" },
      ],
      "@stylistic/operator-linebreak": ["error", "after", {
        overrides: { "?": "before", ":": "before" },
      }],
    },
  },

  // ── Test files: relax rules that fight fixtures/mocks ───────────────────────
  {
    files: ["**/*.test.ts", "**/*.perf.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
);
