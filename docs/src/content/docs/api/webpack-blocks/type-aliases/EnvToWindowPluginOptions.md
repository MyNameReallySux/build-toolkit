---
editUrl: false
next: false
prev: false
title: "EnvToWindowPluginOptions"
---

> **EnvToWindowPluginOptions** = `object`

Defined in: EnvToWindowPlugin.ts:10

Types

## Properties

### mode?

> `optional` **mode?**: `"development"` \| `"production"`

Defined in: EnvToWindowPlugin.ts:22

Build mode. Defaults to `process.env.NODE_ENV`.

***

### outputFile?

> `optional` **outputFile?**: `string`

Defined in: EnvToWindowPlugin.ts:18

Output file name. Defaults to `'env-config.js'`.

***

### publicDir?

> `optional` **publicDir?**: `string`

Defined in: EnvToWindowPlugin.ts:16

Directory to write the generated JS file into. Defaults to `<root>/public`.

***

### rootPath?

> `optional` **rootPath?**: `string`

Defined in: EnvToWindowPlugin.ts:12

Absolute path to the project root. Falls back to compiler.options.context or cwd.

***

### skipDotEnvFile?

> `optional` **skipDotEnvFile?**: `boolean`

Defined in: EnvToWindowPlugin.ts:20

Skip reading a `.env` file — only use process.env values.

***

### tplPath?

> `optional` **tplPath?**: `string`

Defined in: EnvToWindowPlugin.ts:14

Path to the `.env.tpl` file that lists allowed keys.
