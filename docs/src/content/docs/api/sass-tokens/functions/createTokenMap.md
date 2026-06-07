---
editUrl: false
next: false
prev: false
title: "createTokenMap"
---

> **createTokenMap**(`tokensPath`): `Record`\<`string`, [`TokenFileContent`](/api/sass-tokens/type-aliases/tokenfilecontent/)\>

Defined in: packages/sass-tokens/src/sass-token-importer.ts:354

Reads all token YAML files in a directory and returns a map keyed by file
stem, with each value being the processed `{props, meta}` content.

Useful for build tools that need the full token tree at compile time.

## Parameters

### tokensPath

`string`

## Returns

`Record`\<`string`, [`TokenFileContent`](/api/sass-tokens/type-aliases/tokenfilecontent/)\>
