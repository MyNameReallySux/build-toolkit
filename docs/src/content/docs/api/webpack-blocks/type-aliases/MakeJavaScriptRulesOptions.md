---
editUrl: false
next: false
prev: false
title: "MakeJavaScriptRulesOptions"
---

> **MakeJavaScriptRulesOptions** = `object`

Defined in: webpack-blocks.ts:23

Options for [makeJavaScriptRules](/api/webpack-blocks/functions/makejavascriptrules/).

## Properties

### transpileModules?

> `optional` **transpileModules?**: `string`[]

Defined in: webpack-blocks.ts:31

Package name patterns inside `node_modules` that need transpiling
(e.g. ESM-only packages shipping modern syntax). Each entry is a regex
source fragment matched against the resource path.

Defaults to `["@visx", "d3-.*"]`.
