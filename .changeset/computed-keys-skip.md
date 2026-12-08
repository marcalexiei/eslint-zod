---
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
'eslint-plugin-zod-core': patch
---

fix: skip a chain called through a variable key (`z[name]()`, `z.any()[name]()`) instead of reading the variable as a method name.
