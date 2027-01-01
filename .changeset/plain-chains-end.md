---
'eslint-plugin-zod': patch
---

fix: stop asking for a dedicated factory when the type of the schema is unknown

`.strict()` or `.passthrough()` on a property (`schema.shape.a`), and `.int()` or `.email()` after `.apply()`, are no longer reported.
