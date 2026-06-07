---
title: Env & Runtime Config
description: Dotenv loading, client-env filtering, and window._env_ runtime injection.
---

`@build-toolkit/env` solves two related problems:

1. **Build-time env** — loading `.env` files with sane priority and filtering
   which variables may reach a client bundle.
2. **Runtime env** — injecting variables into a deployed SPA via
   `window._env_` so a config change doesn't require a rebuild.

## Build-time: loading and filtering

```ts
import {
  readAndValidateEnvironment,
  getClientEnvironment,
} from "@build-toolkit/env";

// Loads .env.<NODE_ENV>.local, .env.<NODE_ENV>, .env.local, .env
// (first hit per key wins) into process.env.
readAndValidateEnvironment();

// Filter process.env to an explicit allowlist for the client bundle.
const env = getClientEnvironment({
  allowedEnvPatterns: [/^MY_APP_/],
  allowedEnvKeys: ["SENTRY_DSN"],
});

env.raw;                          // { MY_APP_API: "…", NODE_ENV: "development", … }
env.stringified["process.env"];   // JSON-encoded, ready for webpack DefinePlugin
```

:::caution[No implicit prefix]
`allowedEnvPatterns` is **required**. Unlike CRA there is no built-in
`REACT_APP_` filter — pass `[/^REACT_APP_/]` explicitly if you're migrating.
:::

For inspecting env files *without* mutating `process.env`, use `loadEnv`:

```ts
import { loadEnv } from "@build-toolkit/env";

const vars = loadEnv({ path: ".env.production" });
```

## Runtime: `window._env_` injection

The runtime-injection flow has three pieces:

### 1. Declare the contract — `.env.tpl`

A dotenv-format file listing every variable your frontend may read:

```sh
# .env.tpl
MY_APP_API_URL=
MY_APP_FEATURE_FLAG=
```

### 2. Generate `env-config.js`

At deploy (or container start) time, run the CLI:

```sh
gen-env-config            # reads .env.tpl + .env → public/env-config.js
gen-env-config --skip-file  # values from process.env only (e.g. k8s)
```

Each key resolves from `process.env` first, then the `.env` file, then an
empty string — so every declared key always has a slot. The output is a
single assignment, escaped safely for inline `<script>` use:

```js
window._env_ = {
  "MY_APP_API_URL": "https://api.example.com",
  "MY_APP_FEATURE_FLAG": ""
};
```

### 3. Load it before your bundle

```html
<script src="/env-config.js"></script>
```

Your app then reads `window._env_.MY_APP_API_URL` at runtime. Redeploying
with different env values only rewrites `env-config.js` — the bundle is
untouched.

:::tip[Dev mode]
During development, `makeEnvironmentPluginBlock` from
`@build-toolkit/webpack-blocks` regenerates `env-config.js` on every compile
via `EnvToWindowPlugin`, so the same `<script>` tag works in dev and prod.
:::

## API surface

See the [@build-toolkit/env API reference](/api/env/readme/) for every
exported function, including the async `findDotEnvFile` / `readDotEnvFile`
helpers, `extractEnvironmentVariables`, the `serializeEnvToJsAssignment` /
`writeEnvConfigJsToPublicDir` writers, and the exported type guards.
