---
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
'@eslint-zod/utils': patch
---

fix: skip the `prefer-tuple-over-array-length` autofix when the element registers a metadata `id`, which the tuple would register once per item.
