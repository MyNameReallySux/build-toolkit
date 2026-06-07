---
editUrl: false
next: false
prev: false
title: "extractEnvironmentVariables"
---

> **extractEnvironmentVariables**(`allowedKeysMap`, `options?`): `Promise`\<`Record`\<`string`, `string`\>\>

Defined in: dot-env.ts:249

Build the output env map from a template key-set (`allowedKeysMap`).

Resolution order per key:
 1. Currently-loaded `process.env` (via `getClientEnvironment`)
 2. Values supplied in `envVars` (e.g. parsed from a .env file)
 3. Empty string (key is emitted so runtime env-var injection has a slot)

## Parameters

### allowedKeysMap

`Record`\<`string`, `string`\>

### options?

`Partial`\<\{ `allowedEnvPatterns`: `RegExp`[]; `envVars`: `Record`\<`string`, `string` \| `undefined`\>; `logger`: `Logger`; \}\> = `{}`

## Returns

`Promise`\<`Record`\<`string`, `string`\>\>
