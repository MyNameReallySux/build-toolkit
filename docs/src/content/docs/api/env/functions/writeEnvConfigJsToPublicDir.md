---
editUrl: false
next: false
prev: false
title: "writeEnvConfigJsToPublicDir"
---

> **writeEnvConfigJsToPublicDir**(`envVars`, `options?`): `Promise`\<\{ `contents`: `string`; `outputPath`: `string`; \}\>

Defined in: writer.ts:54

Write the serialised env config to `<outDir>/<outputFile>`.
Creates `outDir` if it does not exist.

Returns the written path and the file contents.

## Parameters

### envVars

[`Dictionary`](/api/env/type-aliases/dictionary/)\<`string`\>

### options?

[`WriteEnvConfigOptions`](/api/env/type-aliases/writeenvconfigoptions/) = `{}`

## Returns

`Promise`\<\{ `contents`: `string`; `outputPath`: `string`; \}\>
