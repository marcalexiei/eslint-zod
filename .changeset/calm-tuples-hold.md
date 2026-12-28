---
'@eslint-zod/utils': patch
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
---

fix: skip the `prefer-tuple-over-array-length` autofix for more elements that accept `undefined`

These include conditionals, object members, codecs and literals.
