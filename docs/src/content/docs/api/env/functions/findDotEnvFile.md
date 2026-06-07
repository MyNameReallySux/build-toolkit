---
editUrl: false
next: false
prev: false
title: "findDotEnvFile"
---

> **findDotEnvFile**(`root`, `environment`): `Promise`\<\{ `absolute`: `string`; `relative`: `string`; \}\>

Defined in: dot-env.ts:64

Find the highest-priority .env file for the given environment.
Returns absolute and relative paths.

## Parameters

### root

`string`

### environment

[`NodeEnv`](/api/env/type-aliases/nodeenv/)

## Returns

`Promise`\<\{ `absolute`: `string`; `relative`: `string`; \}\>
