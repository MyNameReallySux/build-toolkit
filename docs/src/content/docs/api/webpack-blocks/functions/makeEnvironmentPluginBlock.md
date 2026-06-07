---
editUrl: false
next: false
prev: false
title: "makeEnvironmentPluginBlock"
---

> **makeEnvironmentPluginBlock**(`options?`): `Configuration`

Defined in: webpack-blocks.ts:425

Adds [EnvToWindowPlugin](/api/webpack-blocks/functions/envtowindowplugin/) in non-production builds so `env-config.js`
regenerates on every dev compile. No-ops in production — run the
`gen-env-config` CLI (from `@build-toolkit/env`) at deploy time instead.

## Parameters

### options?

`Partial`\<[`MakeEnvironmentPluginBlockOptions`](/api/webpack-blocks/type-aliases/makeenvironmentpluginblockoptions/)\> = `{}`

## Returns

`Configuration`
