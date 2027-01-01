---
name: add-rule
description: End-to-end checklist for adding a new ESLint rule to this monorepo — shared rule builder, per-plugin wiring, specs, docs, changesets, and verification. Use whenever creating a new rule (shared across zod/zod-mini or plugin-only) or promoting an existing rule to a shared builder.
---

# Adding a rule

AGENTS.md covers the architecture; this is the list of files to touch.
For a shared rule, copy the shape of `no-unnecessary-readonly`: its builder, and its rule, spec and doc in both plugins.

## 1. Name the rule

- `prefer-<preferred>-over-<replaced>` when one spelling replaces another, `no-<thing>` for a prohibition,
  `consistent-<thing>` for a uniform style, `require-<thing>` for something demanded.
- **Name the subject in every member of a family**, by type and in full:
  `prefer-string-length-over-min-max` and `prefer-map-set-size-over-min-max`, not `collection`, nor `size` alone.
- Length is not a constraint: names run to 39 characters.

A rule that overlaps an existing one keeps its own name, and both docs describe the overlap.

## 2. Write `create`

Pick its place with **Where a rule's code goes** in AGENTS.md:

- **Builder:** `packages/utils/src/rule-builders/<rule-name>.ts` exports `build<RuleName>Create(scope: ZodImportScope)`.
  This is the default for a schema-authoring rule.
- **Pattern:** `packages/utils/src/rule-patterns/<shape>.ts` exports `build<Shape>Create(options)` and its `<Shape>Options` type.
  `options` holds `scope` and the names the callers differ in.
  Name it after the shape (`deprecated-schema-method`), not after a rule.
- **Plugin only:** in the plugin's rule file.

Return `scope.read(context).visitSchemas(...)`, and read checks through `schema.constraints`.
A rule that listens to another node (`consistent-schema-var-name`) reads it with `file.getChain` or `file.resolveSchema`.

A new helper goes in `packages/utils/src/<helper>.ts` with its own spec. Export it from `src/index.ts` only when a plugin imports it.
A check name missing from the shared vocabulary goes in `zod-check-vocabulary.ts`.

## 3. Add the rule to each plugin

`plugins/eslint-plugin-<name>/src/rules/<rule-name>.ts` holds only metadata:

```ts
import { zodImportScope } from '@eslint-zod/utils';
import { buildXxxCreate } from '@eslint-zod/utils/rule-builders/<rule-name>';

import { createZodPluginRule } from '../meta.js';

export const xxx = createZodPluginRule({
  name: '<rule-name>',
  meta: { type, fixable, docs: { description }, messages, schema: [] },
  defaultOptions: [],
  create: buildXxxCreate(zodImportScope),
});
```

`zod/mini` uses `createZodMiniPluginRule` and `zodMiniImportScope`, and core `createZodPluginRule` and `zodCoreImportScope`.
Write the description and messages in the plugin's own API style (`` `.readonly()` `` or `` `z.readonly()` ``).

In `src/index.ts`, add the rule to `indexRulesByName([...])` and to the config it belongs in:
`recommendedRules`, `strictRules`, `stylisticRules` or `allOnlyRules`.
`index.spec.ts` fails when a rule is not registered, has no doc, or is in no config.
Core has only a `recommended` config, and nothing checks that a rule is in it.

## 4. Specs

`src/rules/<rule-name>.spec.ts`, with `RuleTester` from `@typescript-eslint/rule-tester` and `dedent`.

- Every case has a `name`, and a fixable rule asserts `output`.
- Include a valid case whose import is not zod.
- Cover the same scenarios in each plugin, translated with the **`sync-zod-mini` skill**.

## 5. Docs and changeset

- Run `pnpm build:docs` in each plugin directory: it creates the doc and updates the README table.
  Fill in the doc (section order in AGENTS.md, **Rule docs**), then run it again.
- Add one `minor` changeset (`feat:`) listing each plugin, plus `@eslint-zod/utils` if it changed.

## 6. Verify

```bash
pnpm build && pnpm test && pnpm typecheck && pnpm lint
```
