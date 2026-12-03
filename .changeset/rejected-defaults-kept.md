---
'eslint-plugin-zod': patch
---

fix(no-optional-and-default-together): stop pairing `.optional()` and `.default()` across `.nonoptional()`, and stop removing an `.optional()` that follows `.default()` with another method in between.
