---
'eslint-plugin-zod': patch
'@eslint-zod/utils': patch
---

fix(prefer-meta-last): stop reporting calls chained after a parse on a schema property (`z.object({…}).shape.a.parse(x).meta({}).trim()`).
