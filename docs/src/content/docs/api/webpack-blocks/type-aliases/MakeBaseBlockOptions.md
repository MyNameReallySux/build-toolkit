---
editUrl: false
next: false
prev: false
title: "MakeBaseBlockOptions"
---

> **MakeBaseBlockOptions** = `object`

Defined in: webpack-blocks.ts:160

Options for [makeBaseBlock](/api/webpack-blocks/functions/makebaseblock/).

## Properties

### assetModuleFilename

> **assetModuleFilename**: `string`

Defined in: webpack-blocks.ts:166

***

### cwd

> **cwd**: `string`

Defined in: webpack-blocks.ts:167

***

### entry

> **entry**: `Webpack.Configuration`\[`"entry"`\]

Defined in: webpack-blocks.ts:163

Webpack `entry`. Defaults to `{ index: "./src/index.tsx" }`.

***

### localIdentHashSalt?

> `optional` **localIdentHashSalt?**: `string`

Defined in: webpack-blocks.ts:170

***

### mode

> **mode**: `"development"` \| `"production"`

Defined in: webpack-blocks.ts:161

***

### outputFilename

> **outputFilename**: `string`

Defined in: webpack-blocks.ts:165

***

### outputPath

> **outputPath**: `string`

Defined in: webpack-blocks.ts:164

***

### publicPath

> **publicPath**: `string`

Defined in: webpack-blocks.ts:168

***

### shouldExtractCss?

> `optional` **shouldExtractCss?**: `boolean`

Defined in: webpack-blocks.ts:169

***

### transpileModules?

> `optional` **transpileModules?**: `string`[]

Defined in: webpack-blocks.ts:172

Forwarded to [makeJavaScriptRules](/api/webpack-blocks/functions/makejavascriptrules/).
