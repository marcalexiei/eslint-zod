---
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
'eslint-plugin-zod-core': patch
---

fix: stop treating a call through a variable key (`z[string]()`) as a call to the export of that name.
