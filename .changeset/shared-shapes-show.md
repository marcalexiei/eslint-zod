---
'@eslint-zod/utils': patch
'eslint-plugin-zod': patch
---

fix: check a property of a schema variable in every rule

`user.shape.name.optional().nullable()` is now reported as it is on an inline schema.
