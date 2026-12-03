---
'eslint-plugin-zod': patch
---

fix(prefer-meta-last): withhold the fix when moving `.meta()` past `.describe()` or `.register()` would change which metadata wins.
