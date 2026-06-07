# @build-toolkit/sass-tokens

Sass custom importer and build-time utilities for loading design tokens from
YAML files via the `{props, meta}` schema.

## Installation

```bash
pnpm add @build-toolkit/sass-tokens
```

`js-yaml` is a regular dependency — no extra installs needed.

---

## YAML token contract

Token files must follow the `{props, meta}` schema:

```yaml
# tokens.yml

props:          # required — the token values
  color:
    primary: "#3d5afe"
    secondary: "#e91e63"
  spacing:
    sm: 8px
    md: 16px
    lg: 32px
  opacity:
    subtle: 0.12
    full: 1

meta:           # optional — metadata
  keys:         # maps an alias name -> path into `props`
    colorNames:
      - color   # resolves to the list of keys at props.color
```

### `props`

Required. A nested map whose leaf values are strings, numbers, or booleans.
Nesting depth is unlimited; each level becomes a nested Sass map.

### `meta` (optional)

Optional metadata block. Currently one key is supported:

| Key    | Type                          | Description |
|--------|-------------------------------|-------------|
| `keys` | `Record<string, string[]>`    | Each entry maps an alias to an array of key-path segments that locate a node inside `props`. At build time each alias resolves to the list of child key names at that node. |

---

## SCSS output

Given a file named `tokens.yml` (stem = `tokens`), the importer emits:

```scss
$yml-tokens: (           /* Sass map of props */
  "color": (
    "primary": #3d5afe,
    "secondary": #e91e63
  ),
  "spacing": (
    "sm": 8px,
    "md": 16px,
    "lg": 32px
  ),
  "opacity": (
    "subtle": 0.12,
    "full": 1
  )
);

$yml-tokens--meta: (     /* emitted only when meta is present */
  "keys": (
    "colorNames": (primary, secondary)
  )
);
```

Variable naming:
- `$yml-<stem>` — the `props` block.
- `$yml-<stem>--meta` — the `meta` block (omitted if no `meta` key in file).

---

## API

### `createTokenImporter(options?): SassImporter`

Returns a synchronous Sass custom importer. Pass it to the `importer` option of
`sass` / `node-sass` / webpack `sass-loader`.

```ts
import { createTokenImporter } from "@build-toolkit/sass-tokens";

// webpack sass-loader additionalData / importer:
const tokenImporter = createTokenImporter();

// Custom variable prefix ($tokens-<stem> instead of $yml-<stem>):
const custom = createTokenImporter({ prefix: "tokens-" });
```

| Option   | Type     | Default  | Description |
|----------|----------|----------|-------------|
| `prefix` | `string` | `"yml-"` | Prefix for emitted SCSS variable names (`$<prefix><stem>`). |

The importer intercepts any `@import "*.yml"` or `@import "*.yaml"` statement
and resolves it against the configured `includePaths`. Non-YAML imports are
passed through (`null` return).

### `createTokenMap(tokensPath: string): Record<string, TokenFileContent>`

Reads all token YAML files in a directory and returns a map keyed by file stem.
Useful for build-time extraction.

```ts
import { createTokenMap } from "@build-toolkit/sass-tokens";

const tokens = createTokenMap("src/design-tokens");
// tokens["colors"].props  -> { color: { primary: "#3d5afe", ... } }
// tokens["colors"].meta   -> { keys: { colorNames: ["primary", ...] } }
```

### `convertJsToSass(value: ConvertableValue): string`

Low-level converter. Turns any JS primitive, array, or plain object into its
Sass/SCSS string equivalent.

```ts
import { convertJsToSass } from "@build-toolkit/sass-tokens";

convertJsToSass({ primary: "#f00", size: 16 });
// => '(\n  "primary": #f00,\n  "size": 16\n)'
```

---

## Sample `tokens.yml`

A complete sample fixture lives at
`src/fixtures/sample.tokens.yml` in this package and is used by the test suite
as the canonical YAML → SCSS snapshot.

---

## Notes

- The importer has **zero runtime dependencies** beyond `js-yaml` — lodash is
  not used.
- `includePaths` are split on the platform path delimiter (`;` on Windows,
  `:` on POSIX), matching how `sass`/`node-sass` join them.
