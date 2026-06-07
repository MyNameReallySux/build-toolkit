---
editUrl: false
next: false
prev: false
title: "DevOptions"
---

Defined in: types.ts:18

## Extends

- [`BuildOptions`](/api/webpack-blocks/interfaces/buildoptions/)

## Properties

### extra?

> `optional` **extra?**: `Configuration`

Defined in: types.ts:15

Additional webpack config to merge in last.

#### Inherited from

[`BuildOptions`](/api/webpack-blocks/interfaces/buildoptions/).[`extra`](/api/webpack-blocks/interfaces/buildoptions/#extra)

***

### host?

> `optional` **host?**: `string`

Defined in: types.ts:22

Dev server host. Default: webpack-dev-server's own default (`localhost`).

***

### open?

> `optional` **open?**: `boolean`

Defined in: types.ts:24

Open the browser after the server starts. Default: `false`.

***

### port?

> `optional` **port?**: `number`

Defined in: types.ts:20

Dev server port. Default: `3000`.

***

### proxy?

> `optional` **proxy?**: `Record`\<`string`, `string`\>

Defined in: types.ts:26

Proxy target for API requests.

***

### publicPath?

> `optional` **publicPath?**: `string`

Defined in: types.ts:11

Public URL prefix. Default: `"/"`.

#### Inherited from

[`BuildOptions`](/api/webpack-blocks/interfaces/buildoptions/).[`publicPath`](/api/webpack-blocks/interfaces/buildoptions/#publicpath)

***

### root

> **root**: `string`

Defined in: types.ts:7

Absolute path to the project root.

#### Inherited from

[`BuildOptions`](/api/webpack-blocks/interfaces/buildoptions/).[`root`](/api/webpack-blocks/interfaces/buildoptions/#root)

***

### sourceMaps?

> `optional` **sourceMaps?**: `boolean`

Defined in: types.ts:13

Whether to emit source maps. Default: `true` in dev, `false` in prod.

#### Inherited from

[`BuildOptions`](/api/webpack-blocks/interfaces/buildoptions/).[`sourceMaps`](/api/webpack-blocks/interfaces/buildoptions/#sourcemaps)

***

### template?

> `optional` **template?**: `string`

Defined in: types.ts:9

Absolute path to the HTML template.

#### Inherited from

[`BuildOptions`](/api/webpack-blocks/interfaces/buildoptions/).[`template`](/api/webpack-blocks/interfaces/buildoptions/#template)
