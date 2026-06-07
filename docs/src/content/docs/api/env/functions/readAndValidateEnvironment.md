---
editUrl: false
next: false
prev: false
title: "readAndValidateEnvironment"
---

> **readAndValidateEnvironment**(`partialOptions?`): `void`

Defined in: env.ts:27

Load .env files for the current `NODE_ENV` and sanitise `NODE_PATH`.
Mutates `process.env` (intentional — subsequent `getClientEnvironment`
calls will see the loaded values).

## Parameters

### partialOptions?

[`Options`](/api/env/type-aliases/options/)\<[`ReadAndValidateEnvironmentOptions`](/api/env/type-aliases/readandvalidateenvironmentoptions/)\> = `{}`

## Returns

`void`
