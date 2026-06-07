---
title: Sass Design Tokens
description: YAML design tokens as SCSS maps via a Sass custom importer.
---

`@build-toolkit/sass-tokens` lets you keep design tokens in YAML and consume
them from Sass as typed maps — one source of truth for colors, spacing, and
any other scale.

## The token contract

Token files follow a `{props, meta}` schema:

```yaml
# app.tokens.yml
props:            # required — the token values
  color:
    primary: "#3d5afe"
    background: "#fafafa"
  spacing:
    sm: 8px
    md: 16px

meta:             # optional — metadata
  keys:           # alias → path into props
    colorNames:
      - color     # resolves to the key list at props.color
```

## Consuming from Sass

Register the importer (here via `makeSassBlock`, but it works with any
`sass` / `sass-loader` setup):

```ts
import { makeSassBlock } from "@build-toolkit/webpack-blocks";
import { createTokenImporter } from "@build-toolkit/sass-tokens";

makeSassBlock({
  customImporter: createTokenImporter(),
  tokensPath: "./src/tokens", // included in sass includePaths
});
```

Then import the YAML file directly:

```scss
@use "sass:map";
@import "app.tokens.yml";

.button {
  color: map.get(map.get($yml-app, "color"), "primary");
  padding: map.get(map.get($yml-app, "spacing"), "md");
}
```

The importer emits one variable per file (stem of the file name):

```scss
$yml-app: (
  "color": ("primary": #3d5afe, "background": #fafafa),
  "spacing": ("sm": 8px, "md": 16px)
);
$yml-app--meta: (
  "keys": ("colorNames": (primary, background))
);
```

:::note
The variable prefix is configurable:
`createTokenImporter({ prefix: "tokens-" })` → `$tokens-app`.
:::

:::caution[Legacy Sass API]
Custom importer functions use the **legacy** `sass` JS API. When you register
one through `makeSassBlock`, the block automatically sets the sass-loader
`api: "legacy"` option for you. Expect dart-sass deprecation warnings for
`@import` — they're harmless until dart-sass 3.
:::

## Tokens in JavaScript

`createTokenMap` reads a whole token directory at build time:

```ts
import { createTokenMap } from "@build-toolkit/sass-tokens";

const tokens = createTokenMap("src/tokens");
// tokens["app"].props.color.primary === "#3d5afe"
```

Pair it with `makeSassBlock({ tokenMap })` to expose the tree to your app
code as the `TOKENS` global (via webpack DefinePlugin):

```ts
makeSassBlock({ tokenMap: createTokenMap("src/tokens") });

// anywhere in app code:
declare const TOKENS: Record<string, unknown>;
console.log(TOKENS);
```

## Low-level conversion

`convertJsToSass` turns any JS value into its SCSS source representation —
useful if you're building your own pipeline:

```ts
import { convertJsToSass } from "@build-toolkit/sass-tokens";

convertJsToSass({ primary: "#f00", size: 16 });
// => '(\n  "primary": #f00,\n  "size": 16\n)'
```

See the [API reference](/api/sass-tokens/readme/) for all exports.
