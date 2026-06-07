---
editUrl: false
next: false
prev: false
title: "BuildOptions"
---

Defined in: types.ts:5

## Extended by

- [`DevOptions`](/api/webpack-blocks/interfaces/devoptions/)

## Properties

### extra?

> `optional` **extra?**: `Configuration`

Defined in: types.ts:15

Additional webpack config to merge in last.

***

### publicPath?

> `optional` **publicPath?**: `string`

Defined in: types.ts:11

Public URL prefix. Default: `"/"`.

***

### root

> **root**: `string`

Defined in: types.ts:7

Absolute path to the project root.

***

### sourceMaps?

> `optional` **sourceMaps?**: `boolean`

Defined in: types.ts:13

Whether to emit source maps. Default: `true` in dev, `false` in prod.

***

### template?

> `optional` **template?**: `string`

Defined in: types.ts:9

Absolute path to the HTML template.
