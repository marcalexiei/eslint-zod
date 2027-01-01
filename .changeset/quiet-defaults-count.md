---
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
'eslint-plugin-zod-core': patch
---

fix: read the factories spelled with an underscore as schemas

`z._default()` and the `zod/v4/core` factories such as `z._string()` were taken for checks.
