---
editUrl: false
next: false
prev: false
title: "getClientEnvironment"
---

> **getClientEnvironment**(`options`): [`ClientEnvironment`](/api/env/type-aliases/clientenvironment/)

Defined in: env.ts:118

Filter `process.env` to keys matching `allowedEnvPatterns` or
`allowedEnvKeys` and return both raw and JSON-stringified forms.

`allowedEnvPatterns` is **required** — the old implicit `REACT_APP_`
default has been removed.  Callers must supply the patterns their project
uses, e.g. `[/^MY_APP_/]`.

Migration: code that relied on the implicit `REACT_APP_` filter must now
pass `allowedEnvPatterns: [/^REACT_APP_/]` explicitly.

## Parameters

### options

`GetClientEnvironmentArgs`

## Returns

[`ClientEnvironment`](/api/env/type-aliases/clientenvironment/)
