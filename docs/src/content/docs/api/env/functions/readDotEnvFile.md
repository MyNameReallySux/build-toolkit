---
editUrl: false
next: false
prev: false
title: "readDotEnvFile"
---

> **readDotEnvFile**(`filePath`, `options?`): `Promise`\<`Record`\<`string`, `string`\>\>

Defined in: dot-env.ts:83

Read and parse a .env file.  Optionally logs each key/value and filters
empty-string values.

## Parameters

### filePath

`string`

### options?

`Partial`\<\{ `logger`: `Logger`; `shouldFilterEmpties`: `boolean`; \}\> = `{}`

## Returns

`Promise`\<`Record`\<`string`, `string`\>\>
