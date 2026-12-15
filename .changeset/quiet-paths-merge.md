---
'eslint-plugin-zod': patch
'@eslint-zod/utils': minor
---

fix: treat `.openapi()` from `@hono/zod-openapi` and `zod-to-openapi` as metadata, and let `prefer-meta-last` fix past a metadata call writing other keys.
