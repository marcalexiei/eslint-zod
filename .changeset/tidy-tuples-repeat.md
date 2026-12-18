---
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
'@eslint-zod/utils': patch
---

fix: skip the `prefer-tuple-over-array-length` autofix when copies of the element may not build the same schema, such as one registering a metadata `id`.
