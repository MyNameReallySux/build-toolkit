# @build-toolkit/env

Node.js environment helpers for build-time dotenv loading, client-env filtering, and env-config JS file generation.

## Installation

```sh
pnpm add @build-toolkit/env
```

## Core APIs

### `getClientEnvironment(options)`

Filter `process.env` to a safe subset for embedding in client bundles. Returns `raw` (string map) and `stringified` (`process.env`-style JSON-encoded map).

```ts
import { getClientEnvironment } from "@build-toolkit/env";

const env = getClientEnvironment({
  allowedEnvPatterns: [/^MY_APP_/],
  allowedEnvKeys: ["NODE_ENV"],
});

// env.raw       — { MY_APP_HOST: "http://...", NODE_ENV: "development" }
// env.stringified["process.env"] — { MY_APP_HOST: '"http://..."', ... }
// env.isProduction / env.isDevelopment
```

#### `allowedEnvPatterns` is required

There is no built-in prefix — **you must pass patterns explicitly**.

**Migration from the old `env-helper` package:** The previous version automatically included every key matching `/^REACT_APP_/`. To restore that behaviour:

```ts
// Before (implicit):
getClientEnvironment()

// After (explicit):
getClientEnvironment({ allowedEnvPatterns: [/^REACT_APP_/] })
```

If you use multiple prefixes, list them all:

```ts
getClientEnvironment({
  allowedEnvPatterns: [/^REACT_APP_/, /^PUBLIC_/],
  allowedEnvKeys: ["SENTRY_DSN"],
})
```

---

### `readAndValidateEnvironment(options?)`

Load `.env` files for the current `NODE_ENV` into `process.env` (mutating). Call this once at startup before `getClientEnvironment`.

```ts
import { readAndValidateEnvironment } from "@build-toolkit/env";

readAndValidateEnvironment({ dotenvPath: "/path/to/project/.env" });
```

---

### `loadEnv(options?)`

Non-mutating dotenv loader. Reads one or more files and returns the merged key/value map without touching `process.env`.

```ts
import { loadEnv } from "@build-toolkit/env";

const vars = loadEnv({ path: ".env.production" });
```

---

### `findDotEnvFile` / `readDotEnvFile`

Async helpers for locating and parsing `.env` files. Priority order: `.env.<env>.local`, `.env.<env>`, `.env.local`, `.env`.

```ts
import { findDotEnvFile, readDotEnvFile } from "@build-toolkit/env";

const file = await findDotEnvFile(process.cwd(), "development");
const vars = await readDotEnvFile(file.absolute, { shouldFilterEmpties: true });
```

---

### `extractEnvironmentVariables(tpl, options?)`

Build an env output map from a template file's key set. Resolution order per key:

1. Currently-loaded `process.env` (via `getClientEnvironment`)
2. `envVars` option (e.g. parsed from a `.env` file)
3. Empty string `""` — slot is always emitted so runtime injection targets exist

```ts
import { extractEnvironmentVariables } from "@build-toolkit/env";

const tpl = await readDotEnvFile(".env.tpl");
const out = await extractEnvironmentVariables(tpl, { envVars: parsedDotEnv });
```

---

### `serializeEnvToJsAssignment` / `writeEnvConfigJsToPublicDir`

Write env vars to a JS file for runtime injection via `window.<globalName>`.

Escaping applied to output (safe for inline `<script>` embedding):
- `<` / `>` → JS unicode escapes for U+003C / U+003E (prevents `</script>` injection)
- U+2028 / U+2029 line terminators stripped

```ts
import { writeEnvConfigJsToPublicDir } from "@build-toolkit/env";

await writeEnvConfigJsToPublicDir(envVars, {
  outDir: "public",
  outputFile: "env-config.js",
});
// writes: window._env_ = { ... };
```

The `webpack-blocks` sibling package (`@build-toolkit/webpack-blocks`) imports this function for its `EnvToWindowPlugin`.

---

### `throwOnUnhandledErrors(ignorePatterns?)`

Attach an `unhandledRejection` handler that rethrows non-matching errors.

**Migration from the old `env-helper` package:** The previous version hard-coded a `/glsl-shader-loader/` ignore pattern. That default has been removed — callers must supply their own patterns:

```ts
// Before (implicit glsl-shader-loader ignore):
throwOnUnhandledErrors()

// After (explicit):
throwOnUnhandledErrors([/glsl-shader-loader/gi])

// Or with no ignores:
throwOnUnhandledErrors()
```

Same applies to `shouldIgnoreError(err, ignorePatterns)`.

---

## CLI: `gen-env-config`

Generates `public/env-config.js` from a `.env.tpl` template file.

```sh
gen-env-config [--silent] [--skip-file]
```

| Flag | Description |
|------|-------------|
| `--silent` | Suppress all console output |
| `--skip-file` | Don't look for a `.env` file; read values from `process.env` only |

The template file is expected at `<cwd>/.env.tpl`; output goes to `<cwd>/public/env-config.js`.

```json
{
  "scripts": {
    "setup-env": "gen-env-config"
  }
}
```

---

## Type utilities

The package exports a small set of TypeScript utility types used in its own
signatures: `Dictionary`, `ObjectMap`, `Optional`, `Options`, `Entry`,
`EmptyString`, plus the env-specific `EnvConfig`, `LoadEnvOptions`,
`ReadAndValidateEnvironmentOptions`, and `GetClientEnvironmentOptions`.

It also exports type-guard functions: `isDefined`, `isString`, `isNull`,
`isArray`, `isValued`, etc.
