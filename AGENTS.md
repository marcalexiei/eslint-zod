# AGENTS.md

Instructions for any coding agent working in this repo.
`CLAUDE.md` and `.claude` are symlinks to this file and to `.agents/`, so tools that look for their own paths read the same content.

This file holds what the code cannot tell you: conventions, and which helper to reach for.
How each helper behaves is in its JSDoc.

## Repository overview

pnpm monorepo of ESLint plugins for [Zod](https://zod.dev) v4.

| Package                  | Directory                         | Published | Contents                                                     |
| ------------------------ | --------------------------------- | --------- | ------------------------------------------------------------ |
| `eslint-plugin-zod`      | `plugins/eslint-plugin-zod/`      | yes       | rules for `zod`                                              |
| `eslint-plugin-zod-mini` | `plugins/eslint-plugin-zod-mini/` | yes       | rules for `zod/mini`                                         |
| `eslint-plugin-zod-core` | `plugins/eslint-plugin-zod-core/` | yes       | rules for `zod/v4/core`, few on purpose: it is for libraries |
| `@eslint-zod/utils`      | `packages/utils/`                 | yes       | what the plugins share; internal, so its API changes freely  |
| `@eslint-zod/tooling`    | `packages/tooling/`               | no        | config and spec helpers for Vitest, tsdown and the doc tool  |
| `@eslint-zod/zod-api`    | `packages/zod-api/`               | no        | types naming zod's own methods and exports                   |

## Common commands

```bash
# from repo root
pnpm build          # build all packages
pnpm test           # run all test suites
pnpm test:coverage  # run all test suites with coverage + thresholds
pnpm typecheck      # tsc -b (declarations go to dist/ts)
pnpm lint           # lint:js + lint:docs + lint:knip
pnpm lint:publish   # attw per published package, then lint:dts (needs a build first)
pnpm format         # prettier --write

# per-plugin (run from plugin directory or with --filter)
pnpm build:docs     # rebuild plugin + regenerate rule docs
pnpm lint:docs      # check rule docs are up to date
```

## zod vs zod/mini

**`zod`** chains its validation methods. **`zod/mini`** passes standalone checks to `.check()`, and wraps schemas in functions:

```ts
// zod
z.string().min(1).max(10).optional().describe('desc');
// zod/mini
z.optional(z.string().check(z.minLength(1), z.maxLength(10), z.describe('desc')));
```

`zod/mini` chains only `check()` and its alias `with()`, `brand()`, `clone()`, `register()`, `apply()`, `parse()`, `safeParse()`, `parseAsync()` and `safeParseAsync()`.
Its checks are type-specific: `z.minLength` for strings and arrays, `z.gte` for numbers, `z.minSize` for sets and maps. There is no `z.min` or `z.max`.

**Never mix the two styles** in specs, docs, changesets or examples.
`zod`'s `.check()` does accept standalone checks, but `z.string().check(z.minLength(1))` is not its idiom, and `eslint-plugin-zod` does not target it.
One rule builder may serve both styles; each plugin's specs and docs show only its own.

## Architecture

### Where a rule's code goes

- **Metadata** (name, `meta`, `defaultOptions`) is always in the plugin, even when it repeats.
- **A rule shared between plugins** has its `create` in a builder, `packages/utils/src/rule-builders/<rule-name>.ts`.
- **A shape shared between rules**, which differ only in the names they mention, goes in `packages/utils/src/rule-patterns/`, even when one plugin has them all.
  Do not extract a pattern when the rules differ in how they fix: two implementations behind one switch dedupe nothing.
- **A rule of one plugin** keeps its `create` in the plugin.

Plugins never fork shared logic.
When behavior really differs per plugin, the builder exports an options type or function signature that each plugin implements.
Try first to remove the difference, usually through `ZodSchema#constraints`.

Every file in those two directories is public through a wildcard export, so any other helper lives at the root of `packages/utils/src/`.
`src/index.ts` exports only what the plugins import: other helpers are imported by relative path, and an export goes when its last plugin consumer does.

A rule built from a builder passes no type arguments to `createZodPluginRule`: options and message ids are inferred from its `create`.

### Import scopes

Each plugin reads only its own import sources, through `zodImportScope`, `zodMiniImportScope` or `zodCoreImportScope` (`zod-import-scope.ts`).
Rules of `eslint-plugin-zod` never fire on `zod/mini` imports, and vice versa.

Users add sources with `settings.<plugin>.importSources`.
A `{ source, export }` entry is a module with zod's namespace as its one export (`@hono/zod-openapi` exports `z`),
so a fixer that adds a named import must check `file.acceptsNamedImports(declaration)` first.
`scope.isAllowed` means the built-in sources only, which is all the `consistent-import*` rules report on.

### Reading zod code

Every rule reads zod through `ZodFile` (`zod-file.ts`) and `ZodSchema` (`zod-schema.ts`), never by inspecting imports or callees itself:

```ts
return scope.read(context).visitSchemas({
  factory: 'string', // omit for any schema; a list works too
  onSchema({ node, factoryCall, methods }) {
    /* … */
  },
});
```

`onSchema` runs once per schema, on its whole chain, including one in argument position (`.check(z.refine(fn))`).
Spread `visitSchemas` to add visitor keys. A rule with another listener returns `{}` itself when `file.imports` is empty.

Its options widen what is visited:

- `localSchemas`: also a chain on a local variable (`base.optional()`).
  Check the rule's fixer before opting in, as the calls behind the variable are shared with its other uses.
- `importedSchemas`: also a chain on another module's import, whose `source` is `null`.
  It is a bet on the method names: use it only where a wrong guess is cheap, and never to fix.

Easy to get wrong:

- `getChain` reads what is **written** in a call. `resolveSchema` says whether a value is **proven** to be a schema.
- A schema from `getChain` or `visitSchemas` may be a standalone check: test `isProven` when that must not count.
- `factory` includes its namespace, so a rule on numbers must list `coerce.number` too if it covers it.
- `member` is `null` for `string()` and `z['string']()`: **report without a fix** there.
- A rule reports only on `ownCalls`: the others are reported on the variable's own chain, and a fix never touches them.
  So "one of two calls is redundant" holds only inline; across the variable, compare arguments with `areSameArguments`, never by source text.
- A name that both styles use, such as `describe`, is a method in `zod` and a factory in `zod/mini`: search `schema.calls`, which holds both.
- Only a rule on type positions passes `{ includeTypes: true }` to `scope.read`: type-only imports do not exist at runtime.

**In a rule shared between plugins, read checks through `schema.constraints`**, which lists `.min(2)` and `.check(z.minLength(2))` the same way.
Pass their names through `canonicalizeZodConstraintName(constraint, baseType)`, as `.min()` means something else on each type.
`zod-check-vocabulary.ts` is the single source of truth for what a check is called and means: never keep a private table of spellings.

### Writing a fixer

Use the shared helpers, which return `null` when a fix is unsafe. Then report without one.

- `buildZodChainRemoveMethodFix`: remove one method
- `buildZodChainReplacementFix`: replace the factory and one method with a top-level factory
- `buildZodConstraintsRemoveFix`: remove constraints, in either style
- `buildZodWrapperUnwrapFix`: replace a wrapper call with its argument
- `file.getExportText`: how to write a zod export at a given node

A fixer that edits text itself must withhold the fix when:

- `hasCommentInRange`: it would drop a comment
- `hasParenthesizedReceiver`: it cuts at `member.object.range[1]`, which would leave a parenthesis behind

And any fixer must when:

- `readsZodSchemaKind`: it removes a wrapper or swaps the schema, and later code may depend on which schema it is
- `restoresZodMetadata`: the call it removes had dropped earlier metadata
- `mayWriteZodDescription`, `mayWriteZodMetadataId`: it moves or copies a metadata call that may write those.
  `.openapi()`, which OpenAPI libraries add to zod, counts as one.

### Other helpers

- `getIdentifierValue`, `getArgumentValue`, `followArgumentValue`: a value read through variables that are never reassigned
- `isTypeAssertion`, `skipTypeAssertions`: `as`, `satisfies` and `!`; use them rather than listing the three nodes, unless `<T>x` counts too
- `getZodSchemaBaseType`: the type a factory parses to, `null` when a rule should not reason about it
- `isFunctionNode`, `isZodCheckMethodName`, `isZodImmutableFactoryName`, `isZodChainedCheckName`: predicates
- `ZOD_*` constants: lists of zod names; look for one before writing a list

### Conventions in utils

- **A failed lookup returns `null`**, not `undefined`.
- **The `ZOD_*` tables are frozen** with `Object.freeze`, and a spec asserts it.
  Do not deep-freeze in a module-level loop: `sideEffects: false` lets a bundler drop it.
- **A table of zod names is checked against zod's declarations**, with the types of `@eslint-zod/zod-api`, in utils and the plugins alike:
  - exported: `Object.freeze<ReadonlyArray<ZodMethodName>>([…])` typed as `ReadonlyArray<string>`, since those types must never reach published declarations
  - a lookup: `const X: ReadonlySet<string> = new Set<ZodExportName>([…])`, as it is queried with any string
  - only iterated: `ReadonlyArray<ZodExportName>`
  - literal types read elsewhere: `as const satisfies`
  - one inline name: `'name' satisfies ZodMethodName`

### Linter independence

`eslint` is an optional peer, so the plugins must load and type-check without it (an oxlint-only install).
Published code imports one typescript-eslint package, `@typescript-eslint/types`, as `@typescript-eslint/utils` requires both `eslint` and `typescript`.
`no-restricted-imports` enforces this; specs and tooling also use `@typescript-eslint/rule-tester`.

The rule API comes from `rule-types.ts` instead, as structural types. When editing it:

- **Add a member only when a rule needs it.** Each one is a claim that every supported linter provides it.
- **Declare members as properties, not methods.** Methods are compared bivariantly, which would hide a mismatch with the linter's types.

Oxlint reuses one `sourceCode` object for every file, so key a per-file cache by its `ast`.

### TypeScript

- **Two versions are installed.** `@typescript/native` is 7.1: it provides `tsc`, and ESLint and tsdown use it too.
  `typescript` is 6, which typescript-eslint requires as a peer.
  A package that declares the first must declare the second, or pnpm gives typescript-eslint 7.1 and it throws when loaded.
- **Each package has one `tsconfig.json`**, for both `tsc -b` and ESLint, with `references` to the packages it uses.
  A `.ts` file that none includes is an ESLint parsing error.
  The default `include` skips dotfiles, so a config file's name has no leading dot.
- **Workspace imports resolve to source**, without a build, through the `@eslint-zod/source` export condition.

### Tooling package

`packages/tooling/src/` has one directory per tool, and each package's own config file only calls or re-exports its entry.
It is never built or published, so it needs no changeset.

- **A tool entry has no relative imports.** Node loads it without a bundler, and cannot resolve a `.js` specifier to a `.ts` file.
- **The Vitest entry is plain JavaScript**, as CI runs Node 20, which cannot strip types. Spec helpers are separate `.ts` exports.
- **Entries use named exports only.** The package's config file writes the `export default` its tool expects.
- **Spec helpers return data only.** `describe`, `it` and `expect` stay in each plugin's spec.

For specs:

- `createSuggestionCases` writes a case as its code pair. Use it when a spec has more than a handful of suggestion cases.
- `parseCode` gives a utils spec real nodes, rather than hand-built mocks.
  In utils, `read(code)` and `readSchema(code)` (`spec-helpers.ts`) give a `ZodFile` and a `ZodSchema`.

## Shared rules between plugins

A rule is shared when the same file name exists in several plugins' `src/rules/`.
Changing one means changing its counterparts' docs, specs and metadata in the same PR: follow the **`sync-zod-mini` skill** (`.agents/skills/sync-zod-mini/SKILL.md`).

`zod/v4/core` differs in two ways:

- It has no `union` or `enum` factory, only `_union(Class, members)` and the like.
- It has no `z` and no default export, so its `consistent-import` offers only `namespace`.
  `default` is offered by `eslint-plugin-zod` only, as `zod/mini` has no default export either.

To add a rule, follow the **`add-rule` skill** (`.agents/skills/add-rule/SKILL.md`).

## Quality expectations

- Add or update specs for new or changed behavior.
  Coverage thresholds in `vitest.config.ts` sit just below the current baseline: add the missing specs, never lower a threshold.
- Update rule docs (`docs/rules/*.md`) when behavior changes, then run `pnpm build:docs` from the plugin directory.
- Update package READMEs when what they describe changes. The root README and the utils one are written by hand.
- Update this file when a convention changes, or a helper worth reaching for is added.
- Add a changeset for every user-facing change.

## Code style

Comments are short, one line where one line does, and give the reason for a decision the code does not explain.
A rule builder or pattern gets a JSDoc block of a few lines saying what it does and when it bails.
Design discussion belongs in the rule doc or the changeset.

In comments and Markdown, break a line at a full stop where you can, otherwise at a comma, colon, semicolon or dash.
Never wrap mid-phrase to fill the column: when a clause does not fit, shorten the sentence.

## Ecosystem conventions

For what a config name means, what belongs in `all`, or how a rule is named, follow typescript-eslint rather than inventing a policy: users already know it.
Check the installed package, not your memory. Already settled:

- **`all` holds every non-deprecated rule**, overlapping ones included.
  Document the overlap in both rules' docs, and keep one of the two out of every curated config.
- **Rule names** follow the patterns in the `add-rule` skill.

## Changesets

Every change that affects a published package needs a file in `.changeset/`, named with three random words (`noble-shoes-swim.md`):

```md
---
'<package-name>': minor
---

<summary of the change>
```

- **Bump:** `major` for a breaking change, `minor` for a new rule, export or option, `patch` for a fix or other improvement.
- **One file per change, listing every package it touches.**
  Split only for unrelated changes, or when packages need different bumps.
- **Summary:** a conventional-commits title (`feat:`, `fix:`, `refactor:`), plus at most one short sentence.
  It becomes the changelog entry of every package listed, so name the behavior, not the internal behind it.

Releases use Changesets and npm staged publishing: <https://marcalexiei.github.io/contribute/release-npm-staged-publishing.html>

## Rule docs

After the generated header, every `docs/rules/<rule-name>.md` has these sections, in this order (see `array-style.md`):

1. `## Rule Details`: what the rule does and the limits of its analysis
2. `## Why?`: optional
3. `## Options`: only for a rule with options. The generated list first, then explanations, defaults and examples.
4. `## Examples`: `### ❌ Invalid`, then `### ✅ Valid`
5. Rule-specific sections, optional: `## Autofix Behavior`, `## Limitations`, `## Conflict with …`
6. `## When Not To Use It`: optional
7. `## Further Reading`

## Checks outside `pnpm lint`

- **`pnpm lint:publish`** checks the packed tarballs, so it needs a current `dist`.
  Its `lint:dts` step fails when a published declaration names a `zod-api` type or contains `any`; nothing else catches the first.
  A `zod-api` type that is inferred gets expanded into its literal names, which no check reports.
- **The packages are ESM-only.** CommonJS users load them through Node's `require(esm)`, hence the minimum Node versions in `engines`.
- **Git hooks** (`lefthook.yml`): `pre-commit` formats and lints the staged files, `pre-push` type-checks and runs the tests.
  The rest runs only in CI.
  Keep `lefthook` in `allowBuilds` (`pnpm-workspace.yaml`): without its postinstall, `pnpm exec` fails.
