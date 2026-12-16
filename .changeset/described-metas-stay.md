---
'eslint-plugin-zod': patch
---

fix(prefer-meta-last): withhold the fix when moving `.meta()` past another metadata call would change what is written, or keep an `id` a later call drops.
