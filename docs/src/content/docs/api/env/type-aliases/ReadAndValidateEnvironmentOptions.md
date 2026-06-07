---
editUrl: false
next: false
prev: false
title: "ReadAndValidateEnvironmentOptions"
---

> **ReadAndValidateEnvironmentOptions** = `object`

Defined in: types.ts:38

Options for `readAndValidateEnvironment`.

## Properties

### dotenvFiles

> **dotenvFiles**: `string`[]

Defined in: types.ts:46

Extra dotenv file names loaded **before** (i.e. taking precedence over)
the standard `.env.<NODE_ENV>[.local]` family. The literal `.env`
segment in each name is substituted with `dotenvPath`.

***

### dotenvPath

> **dotenvPath**: `string`

Defined in: types.ts:40

Base path of the .env file family. Defaults to `<cwd>/.env`.
