---
'eslint-plugin-zod': patch
'eslint-plugin-zod-mini': patch
'eslint-plugin-zod-core': patch
---

fix: resolve zod imports by scope in every rule

A shadowed `z` and a method called on a parse result are no longer reported, and chains are read through `as`, `!`, computed names and properties.
