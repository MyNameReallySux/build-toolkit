---
editUrl: false
next: false
prev: false
title: "loadEnv"
---

> **loadEnv**(`options?`): [`EnvConfig`](/api/env/type-aliases/envconfig/)

Defined in: load-env.ts:12

Load one or more .env files, apply dotenv-expand interpolation, and return
the resolved key/value map.  Does **not** mutate `process.env`.

This is the non-mutating counterpart to `readAndValidateEnvironment` — use
it when you want to inspect env values without side-effects.

## Parameters

### options?

[`LoadEnvOptions`](/api/env/interfaces/loadenvoptions/) = `{}`

## Returns

[`EnvConfig`](/api/env/type-aliases/envconfig/)
