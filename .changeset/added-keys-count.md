---
'eslint-plugin-zod': patch
'@eslint-zod/utils': patch
---

fix: stop reporting `.partial()` and `.required()` repeated after keys were added, and `.default()` after `.nonoptional()`.
