---
editUrl: false
next: false
prev: false
title: "getPathToSymlinkedNodeModules"
---

> **getPathToSymlinkedNodeModules**(`nodeModulesPath`, `symlinkedPackage`): `string`

Defined in: webpack-blocks.utils.ts:19

Symlinked node_modules helper

Resolve the `node_modules` directory inside a symlinked package so that
loaders can find transitive deps when using pnpm / Yarn PnP.

## Parameters

### nodeModulesPath

`string`

### symlinkedPackage

`string`

## Returns

`string`
