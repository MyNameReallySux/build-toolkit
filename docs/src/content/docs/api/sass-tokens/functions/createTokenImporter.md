---
editUrl: false
next: false
prev: false
title: "createTokenImporter"
---

> **createTokenImporter**(`importerOptions?`): `SyncSassImporter`

Defined in: packages/sass-tokens/src/sass-token-importer.ts:315

Creates a synchronous Sass custom importer that resolves `*.yml` / `*.yaml`
imports by converting their `{props, meta}` structure to SCSS variable
declarations.

Usage (webpack sass-loader / node-sass options):
```ts
import { createTokenImporter } from '@build-toolkit/sass-tokens';
// sass-loader options:
{ importer: createTokenImporter() }
```

## Parameters

### importerOptions?

[`CreateTokenImporterOptions`](/api/sass-tokens/type-aliases/createtokenimporteroptions/) = `{}`

## Returns

`SyncSassImporter`
