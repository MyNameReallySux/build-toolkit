---
editUrl: false
next: false
prev: false
title: "CreateEnvConfigJsFileOptions"
---

Defined in: cli.ts:13

## Properties

### allowedEnvPatterns?

> `optional` **allowedEnvPatterns?**: `RegExp`[]

Defined in: cli.ts:38

Patterns used to filter keys from `process.env` when populating values
from the running environment.  No patterns are included by default.

Migration: callers that relied on the implicit `REACT_APP_` filter must
pass `[/^REACT_APP_/]` explicitly.

***

### nodeEnv?

> `optional` **nodeEnv?**: [`NodeEnv`](/api/env/type-aliases/nodeenv/)

Defined in: cli.ts:30

NODE_ENV override. Defaults to `process.env.NODE_ENV`.

***

### outDir?

> `optional` **outDir?**: `string`

Defined in: cli.ts:26

Output directory. Defaults to `<root>/public`.

***

### outputFile?

> `optional` **outputFile?**: `string`

Defined in: cli.ts:28

Output file name. Defaults to `env-config.js`.

***

### root?

> `optional` **root?**: `string`

Defined in: cli.ts:22

Project root directory. Defaults to `process.cwd()`.

***

### silent?

> `optional` **silent?**: `boolean`

Defined in: cli.ts:15

Suppress all console output.

***

### skipDotEnvFile?

> `optional` **skipDotEnvFile?**: `boolean`

Defined in: cli.ts:20

Skip locating a .env file on disk — read variables from `process.env`
only.

***

### tplPath?

> `optional` **tplPath?**: `string`

Defined in: cli.ts:24

Path to the .env.tpl template file.
