---
'eslint-plugin-zod': patch
---

fix(prefer-meta-last): fix past metadata calls that write other keys, and never move a `.meta()` whose keys hold an `id` or cannot be read.
