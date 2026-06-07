# Contributing to build-toolkit

Thanks for your interest in contributing!

## Setup

Requirements: **Node ≥ 22.13** and **pnpm 11** (`corepack enable` is the
easiest way). The published packages support Node ≥ 20; the higher floor for
development comes from pnpm 11 itself.

```sh
git clone <repo-url>
cd build-toolkit
pnpm install
pnpm build
pnpm test
```

## Project structure

- `packages/*` — the published packages (`@build-toolkit/*`)
- `test-app/` — a private workspace app that runs a **real** production
  webpack build via the `webpack-build` CLI in its test suite. If you touch
  `webpack-blocks`, this is your integration safety net.
- `docs/` — Astro Starlight site; the API reference is generated from TSDoc
  comments at build time, so **documenting an export = writing its TSDoc**.

## Day-to-day commands

```sh
pnpm build         # turbo build (packages, then test-app)
pnpm test          # vitest everywhere, incl. the e2e webpack build
pnpm lint          # eslint (typescript-eslint + @stylistic formatting rules)
pnpm lint:fix      # auto-fix style issues
pnpm check:types   # tsc --noEmit
pnpm docs:dev      # live docs at localhost:4321
```

CI runs `lint`, `build`, `check:types`, and `test` on every PR — all four
must be green.

## Making a change

1. Branch from `main`.
2. Make your change. Add or update tests — bug fixes need a regression test.
3. If the change affects a published package, add a changeset:

   ```sh
   pnpm changeset
   ```

   Pick the affected package(s) and a bump level (`patch` for fixes, `minor`
   for new options/APIs, `major` for breaking changes), and write a short
   human-readable summary. Commit the generated file under `.changeset/`.
4. Open a PR. The release workflow turns merged changesets into a version PR
   and publishes to npm when that PR merges.

## Style

- Formatting and lint style are enforced by ESLint (`@stylistic`) — run
  `pnpm lint:fix` rather than hand-formatting.
- Public exports need TSDoc comments (they feed the docs site).
- Conventional-commit style messages (`fix:`, `feat:`, `docs:`, `chore:`…)
  are appreciated.
