---
'eslint-plugin-zod': patch
'@eslint-zod/utils': patch
---

fix(no-duplicate-schema-methods): stop comparing `.partial()`, `.required()`, `.extract()` and `.exclude()` arguments that read a property or a reassigned variable.
