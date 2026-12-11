---
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
'eslint-plugin-zod-core': patch
'@eslint-zod/utils': patch
---

fix: stop treating a call through a variable key (`z[name]()`, `z.string()[name]()`) as a zod schema, instead of reading the variable as a method name.
