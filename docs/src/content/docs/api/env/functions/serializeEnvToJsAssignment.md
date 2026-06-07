---
editUrl: false
next: false
prev: false
title: "serializeEnvToJsAssignment"
---

> **serializeEnvToJsAssignment**(`contents`, `globalName?`): `string`

Defined in: writer.ts:27

Serialise an env map to a JS snippet that assigns to `window.<globalName>`.

Escaping strategy (safe for inline `<script>` use):
 - `<`  -> JS unicode escape for U+003C  (prevents `</script>` injection)
 - `>`  -> JS unicode escape for U+003E
 - U+2028 / U+2029 line-terminators are stripped

## Parameters

### contents

[`Dictionary`](/api/env/type-aliases/dictionary/)\<`string`\>

### globalName?

`string` = `"_env_"`

## Returns

`string`
