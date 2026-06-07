---
editUrl: false
next: false
prev: false
title: "GetClientEnvironmentOptions"
---

> **GetClientEnvironmentOptions** = `object`

Defined in: types.ts:59

Options for `getClientEnvironment`.

`allowedEnvPatterns` is **required** — there is no built-in prefix anymore
(the old `REACT_APP_` default has been removed). Pass the patterns your
project uses, e.g. `[/^MY_APP_/]`.

Migration: callers that relied on the implicit `REACT_APP_` filter must now
pass `allowedEnvPatterns: [/^REACT_APP_/]` explicitly.

## Properties

### allowedEnvKeys

> **allowedEnvKeys**: `string`[]

Defined in: types.ts:63

Exact env-var names to always include (e.g. `["SENTRY_DSN"]`).

***

### allowedEnvPatterns

> **allowedEnvPatterns**: `RegExp`[]

Defined in: types.ts:65

Patterns matched against env-var names (e.g. `[/^MY_APP_/]`).

***

### publicUrl

> **publicUrl**: `string`

Defined in: types.ts:61

Public URL prefix exposed as `PUBLIC_URL`. Defaults to `"/"`.
