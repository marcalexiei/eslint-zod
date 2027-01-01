---
name: sync-zod-mini
description: Translation table and checklist for keeping shared rules in sync between eslint-plugin-zod and eslint-plugin-zod-mini (and zod-core where applicable). Use when editing the docs, specs, or behavior of any rule that exists in more than one plugin, or when writing zod/mini code examples.
---

# Syncing shared rules across plugins

A rule is shared when the same file name exists in several plugins' `src/rules/`. Changing one means changing the others in the same PR.

## Files to keep in sync (per rule)

| File                       | What "in sync" means                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| `docs/rules/<rule>.md`     | Same section structure and prose intent; every code example translated                          |
| `src/rules/<rule>.spec.ts` | Same valid/invalid scenarios by name; code translated                                           |
| `src/rules/<rule>.ts`      | Same options/messages intent; `docs.description` and message text use the plugin's own spelling |

After doc edits, run `pnpm build:docs` in **each** touched plugin directory.

## Translation table (zod → zod/mini)

Import source: `'zod'` → `'zod/mini'` (core: `'zod/v4/core'`). Namespace import `import * as z from …` is used in both.

**Wrappers** — chained method becomes a wrapping call:

| zod                     | zod/mini                 |
| ----------------------- | ------------------------ |
| `z.string().optional()` | `z.optional(z.string())` |
| `z.string().nullable()` | `z.nullable(z.string())` |
| `z.string().readonly()` | `z.readonly(z.string())` |

**Checks** — chained method becomes a standalone `$ZodCheck` passed to `.check(...)`:

| zod                                                       | zod/mini                                                                   |
| --------------------------------------------------------- | -------------------------------------------------------------------------- |
| `z.string().min(1).max(5)`                                | `z.string().check(z.minLength(1), z.maxLength(5))`                         |
| `z.array(x).min(2)`                                       | `z.array(x).check(z.minLength(2))`                                         |
| `z.number().min(1).max(5)`                                | `z.number().check(z.gte(1), z.lte(5))`                                     |
| `z.set(x).min(2)` / `z.map(...).max(3)`                   | `.check(z.minSize(2))` / `.check(z.maxSize(3))`                            |
| `z.string().length(3)`                                    | `z.string().check(z.length(3))`                                            |
| `z.string().refine(fn)`                                   | `z.string().check(z.refine(fn))`                                           |
| `z.string().trim()` / `.toLowerCase()` / `.overwrite(fn)` | `.check(z.trim())` / `.check(z.toLowerCase())` / `.check(z.overwrite(fn))` |
| `z.string().describe('d')`                                | `z.string().check(z.describe('d'))`                                        |
| `z.string().meta({...})`                                  | `z.string().check(z.meta({...}))`                                          |

**String formats** — the deprecated chained spellings do not exist in zod/mini; use the top-level factory:

| zod (deprecated)        | zod (preferred) / zod-mini |
| ----------------------- | -------------------------- |
| `z.string().email()`    | `z.email()`                |
| `z.string().uuid()`     | `z.uuid()`                 |
| `z.string().datetime()` | `z.iso.datetime()`         |

Use `minLength` for strings and arrays, `gte`/`lte` for numbers, and `minSize` for sets and maps. `zod/mini` has no `z.min` or `z.max`.

**Unchanged:** schema factories (`z.object`, `z.array`, `z.enum`, …), and the methods `zod/mini` chains too (listed in AGENTS.md, **zod vs zod/mini**).

## Guardrails

- **Never mix the two styles** in an example, spec, doc or changeset.
- Rule names, message ids and option shapes are the same in every plugin. Only the spellings in text and code examples differ.
- Do not write a table of spellings in a rule: see **Reading zod code** in AGENTS.md.

## Final check

```bash
pnpm test && pnpm lint
```

Then search for the wrong style: `.check(z.` in the specs and docs of `eslint-plugin-zod`, and chained `.min(` or `.optional()` in those of `eslint-plugin-zod-mini`.
