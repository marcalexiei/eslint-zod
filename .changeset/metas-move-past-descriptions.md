---
'eslint-plugin-zod': patch
---

fix(prefer-meta-last): move `.meta()` past a `.describe()` it does not override, and withhold the fix on an `id`, keys that cannot be read, or `.openapi()`.
