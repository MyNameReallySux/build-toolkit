# @build-toolkit/webpack-blocks

## 0.2.0

### Minor Changes

- b0c6c12: Open-source readiness release: bug-fix pass and API cleanup.

  **@build-toolkit/env**

  - `getNodeModulePaths` now actually returns `NODE_PATH` entries (the concat result was discarded)
  - `isEntryDefinedAndHasValue` checks the entry's members instead of the tuple itself
  - `getServedPath` migrated off the deprecated `url.parse`
  - git/hg detection no longer logs errors on the expected not-a-repo path
  - `gen-env-config` CLI no longer sleeps 4 seconds per run
  - Removed deprecated shim modules and app-specific utility types from the public surface (`Pair`, `KeyValue`, `Id`, `Changes`, `Lambda`, `DeepPartial`, …) — `Dictionary`, `ObjectMap`, `Optional`, `Options`, `Entry`, `EmptyString` and all env option types remain

  **@build-toolkit/sass-tokens**

  - Importer splits `includePaths` on the platform path delimiter (was broken on macOS/Linux)
  - New `createTokenImporter({ prefix })` option for custom SCSS variable prefixes

  **@build-toolkit/webpack-blocks**

  - `webpack-build` / `webpack-dev` now drive the webpack / webpack-dev-server Node API directly and load TypeScript configs via jiti v2 — `webpack-cli` and `ts-node` are no longer involved
  - `EnvToWindowPlugin` no longer crashes resolving `.env` files (ESM `require` bug)
  - `makeSassBlock` `tokenMap` no longer corrupts empty strings in the `TOKENS` global
  - CSS modules: `.module.css` files are now hashed (not just `.module.scss`), hashes are identical across operating systems, and the default-import contract survives css-loader v7
  - `makeBaseBlock` registers `MiniCssExtractPlugin` when `shouldExtractCss` is set (extract builds previously crashed)
  - `makeSassBlock` sets sass-loader `api: "legacy"` automatically when a custom importer is supplied; new `api` option
  - New options: `makeJavaScriptRules({ transpileModules })`, `makeBaseBlock({ entry, transpileModules })`, `devConfig` `host`/`open`
  - Loaders referenced by the rule factories are declared as optional peer dependencies

### Patch Changes

- Updated dependencies [b0c6c12]
  - @build-toolkit/env@0.2.0
