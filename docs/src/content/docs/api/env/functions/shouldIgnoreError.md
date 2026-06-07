---
editUrl: false
next: false
prev: false
title: "shouldIgnoreError"
---

> **shouldIgnoreError**(`err`, `ignorePatterns?`): `boolean`

Defined in: functions.ts:184

Returns true if `err` matches any of the provided ignore patterns.
No patterns are hard-coded — callers supply the list.

## Parameters

### err

`ErrnoException`

### ignorePatterns?

`RegExp`[] = `[]`

## Returns

`boolean`
