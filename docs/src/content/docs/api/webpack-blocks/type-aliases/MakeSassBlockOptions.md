---
editUrl: false
next: false
prev: false
title: "MakeSassBlockOptions"
---

> **MakeSassBlockOptions** = `object`

Defined in: webpack-blocks.ts:226

Sass block

## Properties

### api?

> `optional` **api?**: `"legacy"` \| `"modern"` \| `"modern-compiler"`

Defined in: webpack-blocks.ts:245

sass-loader `api` option. Legacy importer functions (like the one from
`@build-toolkit/sass-tokens`) only work with the `"legacy"` API, so this
defaults to `"legacy"` whenever `customImporter` is provided; otherwise
the loader's own default is used.

***

### customImporter?

> `optional` **customImporter?**: `unknown`

Defined in: webpack-blocks.ts:238

A sass-importer compatible with `sass-loader`'s `sassOptions.importer`.
When omitted, no custom importer is registered.

***

### cwd

> **cwd**: `string`

Defined in: webpack-blocks.ts:230

***

### localIdentHashSalt?

> `optional` **localIdentHashSalt?**: `string`

Defined in: webpack-blocks.ts:233

***

### nodeModulesPath

> **nodeModulesPath**: `string`

Defined in: webpack-blocks.ts:227

***

### publicPath

> **publicPath**: `string`

Defined in: webpack-blocks.ts:231

***

### sassPath

> **sassPath**: `string`

Defined in: webpack-blocks.ts:228

***

### shouldExtractCss?

> `optional` **shouldExtractCss?**: `boolean`

Defined in: webpack-blocks.ts:232

***

### tokenMap?

> `optional` **tokenMap?**: `Record`\<`string`, `unknown`\>

Defined in: webpack-blocks.ts:250

Arbitrary token map to expose as the `TOKENS` global via DefinePlugin.
When omitted, no DefinePlugin is added.

***

### tokensPath

> **tokensPath**: `string`

Defined in: webpack-blocks.ts:229
