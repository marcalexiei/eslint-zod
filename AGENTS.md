# AGENTS.md

Instructions for any coding agent working in this repo.
`CLAUDE.md` and `.claude` are symlinks to this file and to `.agents/`, so tools that look for their own paths read the same content.

## Repository overview

pnpm monorepo containing three ESLint plugins and a shared utilities package for [Zod](https://zod.dev) v4.

| Package                  | Directory                         | Published |
| ------------------------ | --------------------------------- | --------- |
| `eslint-plugin-zod`      | `plugins/eslint-plugin-zod/`      | yes       |
| `eslint-plugin-zod-mini` | `plugins/eslint-plugin-zod-mini/` | yes       |
| `eslint-plugin-zod-core` | `plugins/eslint-plugin-zod-core/` | yes       |
| `@eslint-zod/utils`      | `packages/utils/`                 | yes       |
| `@eslint-zod/tooling`    | `packages/tooling/`               | no        |
| `@eslint-zod/zod-api`    | `packages/zod-api/`               | no        |

`eslint-plugin-zod-core` targets `zod/v4/core` (the low-level package used by library authors). It is intentionally small — most schema-authoring rules do not apply to it.

`@eslint-zod/tooling` is a private workspace package holding everything tool-related that would otherwise be duplicated per package: one directory per tool, and one export per entry.

| Export                                         | File                                | Contents                                                                          |
| ---------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------- |
| `@eslint-zod/tooling/vitest`                   | `src/vitest/index.js`               | `definePluginTestProject(name)`                                                   |
| `@eslint-zod/tooling/vitest/spec-helpers`      | `src/vitest/spec-helpers.ts`        | data helpers for the plugins' `index.spec.ts` consistency specs                   |
| `@eslint-zod/tooling/vitest/rule-tester-cases` | `src/vitest/rule-tester-cases.ts`   | `createSuggestionCases(rule, { messageId, suggestionMessageId, data? })`          |
| `@eslint-zod/tooling/vitest/parse-code`        | `src/vitest/parse-code.ts`          | `parseCode(code)`: real nodes with parents and scopes, picked by esquery selector |
| `@eslint-zod/tooling/tsdown`                   | `src/tsdown/index.ts`               | `definePluginTsdownConfig(overrides?)`                                            |
| `@eslint-zod/tooling/eslint-doc-generator`     | `src/eslint-doc-generator/index.ts` | `eslintDocGeneratorConfig`                                                        |

Every one of those tools is invoked per package, so each package keeps its own config file — reduced to a call or a re-export. Two constraints shape the package, both learned from CI:

- **A tool entry has no relative imports.** Each tool loads the per-package config file, sees a bare import, externalizes it and hands the file to Node — which resolves neither a `.js` specifier pointing at a `.ts` file nor a directory sibling. Keep an entry's whole implementation in its own file; a file that is only referenced, never imported (`rule-tester-setup.ts`, loaded by Vitest as a setup file), may sit beside it.
- **The Vitest entry is plain JavaScript.** The test matrix includes Node 20, which cannot strip types, so `vitest.config.ts` loading a `.ts` entry fails with `ERR_UNKNOWN_FILE_EXTENSION`. `src/vitest/index.d.ts` gives it types and `index.js` annotates its implementation against that declaration (`@type {typeof import('./index.js').…}`), so drift between the two is a type error. `allowJs`/`checkJs` are set in this package only. The other tools never run on Node 20 — tsdown's own `engines` require `^22.18 || >=24.11` — so their entries stay TypeScript. Anything that is not tool config (the spec helpers) belongs in its own `.ts` file with its own export.

`createSuggestionCases` builds the `InvalidTestCase` objects for a rule whose invalid cases all report one messageId and offer at most one suggestion, so a case is written as its code pair rather than a dozen lines of scaffolding.
Both ids and the options tuple are inferred from the rule passed in, so a messageId it does not declare is a type error.
Reach for it when a spec has more than a handful of suggestion cases; `prefer-validate` has forty-odd per plugin and was almost entirely boilerplate before.

`parseCode` parses through ESLint with the typescript-eslint parser, so a spec of a utils helper works on the nodes a rule would see rather than hand-built mocks.
`find`/`findAll` pick nodes by esquery selector, and `applyFix` returns the code after a fix, so a fix helper is asserted on its output text.
In `@eslint-zod/utils`, `src/spec-helpers.ts` adds `read(code)`, which gives the code's `ZodFile`, and `readSchema(code)`, the `ZodSchema` of its last call.

Every entry uses **named exports only** — the per-package config file is where the tool's expected `export default` is written. The spec helpers return data only: all `describe`/`it` blocks and `expect` assertions stay in each plugin's own spec. The package is consumed source-only and is never built or published; changes to it need no changeset.

`@eslint-zod/utils` is a dependency of each plugin — consumers do not need to install it directly.

## Common commands

```bash
# from repo root
pnpm build          # build all packages
pnpm test           # run all test suites
pnpm test:coverage  # run all test suites with coverage + thresholds
pnpm typecheck      # tsc -b, TypeScript 7.1 (project references; declarations go to dist/ts)
pnpm lint           # lint:js + lint:docs + lint:knip
pnpm lint:publish   # attw per published package (needs a build first)
pnpm format         # prettier --write

# per-plugin (run from plugin directory or with --filter)
pnpm build:docs     # rebuild plugin + regenerate rule docs
pnpm lint:docs      # check rule docs are up to date
```

## Architecture

### Import source scoping

Each plugin is scoped to its own import sources via the `ZodImportScope` class in `packages/utils/src/zod-import-scope.ts`, which also exports three pre-built instances:

- `zodImportScope` (`eslint-plugin-zod`) — `'zod'`, `'zod/v4'`, `'zod/v3'`
- `zodMiniImportScope` (`eslint-plugin-zod-mini`) — `'zod/mini'`, `'zod/v4-mini'`
- `zodCoreImportScope` (`eslint-plugin-zod-core`) — `'zod/v4/core'`

There is no 'all' scope — rules in `eslint-plugin-zod` never fire on `zod/mini` imports and vice versa. Rules see only the scope's imports, through `scope.read(context)`.

Users add sources per plugin through `settings.<plugin>.importSources` (`zod`, `zod-mini`, `zod-core`).
`scope.getSources(context.settings)` reads them, along with the scope's own sources.
A `{ source, export }` entry is a module whose one export is zod's namespace (`@hono/zod-openapi` exports `z`), so only that specifier is tracked.
`scope.isAllowed` still means the built-in sources only, which is all `consistent-import` and `consistent-import-source` report on,
and a fixer that adds a named import must check `file.acceptsNamedImports(declaration)` first.

### Shared utilities (`@eslint-zod/utils`)

`@eslint-zod/utils` exposes four groups of export paths:

- `@eslint-zod/utils` (`packages/utils/src/`) — AST parsing, import tracking, traversal, and fixer helpers
- `@eslint-zod/utils/rule-types` (`packages/utils/src/rule-types.ts`) — the linter's rule API as structural types (see **Linter independence** below); kept off the root, which is about Zod, and where a bare `Scope` would sit beside `ZodImportScope`
- `@eslint-zod/utils/rule-builders/<rule-name>` (`packages/utils/src/rule-builders/`) — one export per shared rule builder; the file name matches the rule name (e.g. `consistent-import.ts` → `@eslint-zod/utils/rule-builders/consistent-import`)
- `@eslint-zod/utils/rule-patterns/<pattern-name>` (`packages/utils/src/rule-patterns/`) — recurring rule shapes parameterized by the names they differ in (see **Rule patterns** below)

The builder and pattern groups are exposed by a single wildcard exports-map entry each (`./rule-builders/*`, `./rule-patterns/*`), so adding a file is enough — there is no per-file entry to keep in sync. Every file in those directories is therefore public: helpers that are not builders or patterns live at `src/` root instead (e.g. `import-syntax-helpers.ts`, re-exported through `consistent-import`).

The `ImportSyntax` type is exported from `@eslint-zod/utils/rule-builders/consistent-import` (not from the root).
It lists every syntax the builder can enforce, not what a plugin offers:
each plugin declares its own `SYNTAXES` tuple for the schema `enum`.
When that tuple is a strict subset, it is also the builder's type argument, so `defaultOptions` cannot name a syntax the plugin does not offer.

**Every rule reads zod through two classes**, `ZodFile` (`zod-file.ts`) and `ZodSchema` (`zod-schema.ts`):

```ts
return scope.read(context).visitSchemas({
  factory: 'string', // omit for any schema; a list works too
  onSchema({ node, factoryCall, methods }) {
    /* … */
  },
});
```

`scope.read(context)` gives the file being linted as a `ZodFile`, one per file, shared by every rule.
It follows references by lexical scope, so a shadowed `z` is never zod and an import may come after its use.
`{ includeTypes: true }` also reads type-only imports, for a rule on **type positions** (`consistent-schema-output-type-style` is the one such rule):
elsewhere those bindings are erased at runtime, and a call site must not see them.

- `visitSchemas({ factory?, localSchemas?, importedSchemas?, onSchema })` — **the standard shape for a schema rule.**
  `onSchema` runs once per schema, on its whole chain.
  In a file without a zod import it returns `{}`, so the linter skips the rule.
  Spread it to add visitor keys; a rule with another listener returns `{}` itself when `file.imports` is empty.
  - `localSchemas` also visits a chain on a local variable (`const base = z.string(); base.optional()`).
    Opt a rule in only after checking its fixer: the calls behind the variable are shared with its other uses, so a fix must leave them alone.
  - `importedSchemas` also visits a chain on another module's import (`imported.optional()`), whose `source` is `null`.
    It is a bet on the method names, so use it only where a wrong guess is cheap, and never to fix.
    `makeSchema().optional()` and a call straight on a module namespace (`helpers.optional()`) are not matched.
- `getChain(node)` — the chain a call ends, as a `ZodSchema`: of a schema, a check (`z.minLength(1)`) or another module's import.
  Use it to read what is **written** in a call, and `resolveSchema` to ask whether a value is a schema.
  `null` for a helper (`z.toJSONSchema(schema)`), a parse result and any other value.
- `resolveSchema(node)` — the schema any expression is **proven** to hold, followed through variables that are never reassigned.
  `null` for a check, an imported chain, a property or a helper's result.
- `isSchemaOrProperty(node)` — whether an expression is a proven schema or a property of one (`user.shape.name`)
- `getImport(identifier)` / `resolveExport(node)` — the zod import an identifier refers to, and the export an expression names (`z.iso.date` → `iso.date`)
- `getExportText(name, at, source)` — how a fixer must write an export at a node (`union` or `z.union`, in the style of `source` when both are imported), `null` when no import provides it there

A `ZodSchema` is the run of calls building **one schema**.
A method that does not return a schema (`.parse(x)`, `.meta()` without arguments) ends it,
and a property access starts another one: `z.object({…}).partial().shape.a.optional()` holds two.

- `factory` — the export building it, **its namespace included**: `string`, `iso.date`, `coerce.number`.
  A rule on numbers must list `coerce.number` too if it covers it.
  `null` when unknown: after a property access, or on an imported schema.
- `calls` — every call, the factory first; `factoryCall` and `methods` split them, so no rule has to tell a factory from a method
- `binding`, `ownStart`, `ownCalls` — the local variable the chain continues from, and the calls written here rather than behind it.
  `binding` is also set after a property of the variable (`user.shape.a.optional()`), where no call sits behind it.
  A rule reports only on its own calls: the others are reported on the variable's chain, and a fix never touches them.
  A call behind the variable cannot be deleted, so "one of two calls is redundant" holds only inline:
  compare arguments across the variable with `areSameArguments` (`src/are-same-arguments.ts`), never by source text.
- `typeEnd` — index of the first method giving a schema of another type (`.array()`, `.pipe()`), past which a check is about something else
- `constraints` — the chained methods and the zod calls passed to `.check(...)` as one list (`ZodSchemaConstraint`).
  **This is the standard way to read a schema's checks in a rule shared between plugins**:
  a chained `.min(2)` (`zod`) has `origin: 'chained'` and `z.minLength(2)` in `.check(...)` (`zod/mini`) has `origin: 'check-argument'`.
  Names are left as written, so pass them through `canonicalizeZodConstraintName` below.
  `isZodCheckMethodName(name)` tells `.check(...)` and its alias `.with(...)` from the other methods.
- `isProven` — whether it surely builds a schema: `false` for a standalone check, an unknown export and an imported chain.
  Schemas from `resolveSchema` always are; check it on the ones from `getChain` and `visitSchemas` when a check must not count.

A `ZodCall` is `{ name, node, member }`, where `member` is the callee a fixer can rename in place.
It is `null` for a bare named import (`string()`) and a computed name (`z['string']()`): **report without a fix** there.

Other helpers (most are internal, imported by relative path; the README lists the root exports):

- `getIdentifierValue(sourceCode, identifier)` (`src/get-binding-initializer.ts`) — the initializer of a variable that is
  declared once, with a plain name, and never reassigned, whether `const`, `let` or `var`, with `as`, `satisfies` and `!` skipped.
  `getArgumentValue(sourceCode, argument)` is a call argument's value read the same way (`null` for a spread).
  `followArgumentValue` also follows a chain of such variables (`const alias = base`), `null` on a cycle.
  `isTypeAssertion(node)` tells those three nodes apart; use it rather than listing them, unless `<T>x` counts too.
- `isFunctionNode(node)` (internal) — whether a node is a function, declared, expressed or as an arrow
- `getZodSchemaBaseType(factory)` — maps a factory to its base type category (`string`, string formats and `iso.*` included, `number`, `bigint`, `array`, `object`, …); `null` for factories rules should not reason about
- `buildZodChainRemoveMethodFix` / `buildZodChainReplacementFix` — fixer helpers
- `hasCommentInRange(sourceCode, range, kept?)` — whether a comment sits inside a range, outside the nodes whose text the fix keeps. A fixer that removes or rewrites text must check it and withhold the fix rather than drop the comment; the chain fixer helpers always do, so they take a required `sourceCode`
- `readsZodSchemaKind(sourceCode, call)` — whether later code may depend on the kind of schema `call` builds: a property read, `instanceof`, or `.unwrap()`, `.removeDefault()`, `.removeCatch()`, `.apply()`, directly or through a local variable. Once the schema is passed, stored or returned, any such read in the file counts; other files are not seen. A fixer that removes a wrapper or swaps the schema must withhold its fix there.
- `restoresZodMetadata(schema, index?)` — whether removing the call at `index` would bring back metadata it dropped (`.meta({ title: 't' }).readonly()`), which a fixer must also withhold on
- `isZodMetadataWritingMethod(name)` (internal) — whether a method writes metadata: `.describe()`, `.meta()`, `.register()`, and `.openapi()`.
  `@hono/zod-openapi` and `zod-to-openapi` add `.openapi()` to Zod's prototype, so it is the one non-Zod name the rules know.
- `mayWriteZodDescription(call)` — whether a metadata call may replace the description.
  A fixer moving `.meta()` withholds its fix past `.register()`, in any chain with `.openapi()`, and past `.describe()` when `.meta()` may write `description`
- `mayWriteZodMetadataId(call)` — whether a metadata call may register an `id`, which `z.toJSONSchema()` rejects when two schemas share it.
  A fixer that copies a schema's text withholds its fix on it (`prefer-tuple-over-array-length`)
- `hasParenthesizedReceiver(member)` — whether a member's object is parenthesized (`(z.string()).min(1)`). A fixer that cuts at `member.object.range[1]` must check it and withhold the fix, or it leaves the closing parenthesis behind; both helpers above already do
- `buildZodConstraintsRemoveFix` — removes a set of `ZodSchemaConstraint`s from a chain, whatever their origin: chained constraints are removed as methods; check-argument constraints remove the whole containing `.check(...)`, but only when every argument of that call is targeted (never orphans an unrelated check). Returns `null` when removal is unsafe, so callers report without fixing.
- `buildZodWrapperUnwrapFix` — replaces a single-argument wrapper call with its argument (e.g. `z.readonly(z.string())` → `z.string()`), preserving any chain on the wrapper; returns `null` when the call doesn't have exactly one non-spread argument, when that argument is not an identifier, member or call and the wrapper is not itself an argument (it could need parentheses), or when a comment would be dropped.
- `ZOD_NON_SCHEMA_PRODUCING_METHODS` — array of method names that do not return a schema (parse, error formatters)
- `isZodSchemaFactoryName(name)` / `isZodNonSchemaHelperName(name)` — whether calling an export builds a schema (`string`, `_default`, core's `_string`), or gives neither a schema nor a check (`toJSONSchema`, `locales.en`).
  `getChain` already applies both, so a rule needs neither: it gets `null` for a helper, and `isProven` tells schemas from checks
- `ZOD_MUTATING_CHECK_NAMES` — array of Zod check names that mutate the validated value (`trim`, `toLowerCase`, `toUpperCase`, `normalize`, `overwrite`, `slugify`); used in `zod` as chained methods and in `zod-mini` as standalone `.check(...)` arguments (`slugify` exists in `zod` only)
- `ZOD_RECORD_FACTORY_NAMES` — the record factories, whose first argument is the key schema; shared by `no-transform-in-record-key` and the trim rules' record-key guard
- `isZodImmutableFactoryName(factory)` (internal) — whether a factory's parsed output is already immutable (primitives/scalars, number sub-types, string formats, `iso.*` included); containers are not. It reads `getZodSchemaBaseType` rather than restating its names, plus the scalars that one does not map
- `ZOD_STRING_FORMAT_NAMES` — array of every string-format factory name (`email`, `uuid`, `iso.date`, …), all parsing to `string`; shared by `getZodSchemaBaseType` and the check vocabulary.
  It is derived from `ZOD_STRING_FORMAT_METHODS`, plus the formats that never had a chained spelling

`canonicalizeZodConstraintName(constraint, baseType)` / `getZodCheckDescriptor(name)` (`zod-check-vocabulary.ts`) — **the single source of truth for what a check is called and what it means.** Chained spellings are type-dependent (`.min()` is `minLength` on a string, `gte` on a number, `minSize` on a set) and deprecated chained formats reduce to their top-level replacement (`.datetime()` → `iso.datetime`). Rules must canonicalize through this rather than keeping a private spelling table — that duplication is what the module exists to prevent.
`isZodChainedCheckName(name)` in the same module tells whether a chained method is one of those checks on any base type.

Four conventions the utils package holds to:

- **Lookup misses return `null`**, not `undefined` — `getZodSchemaBaseType`, `getZodCheckDescriptor`, `canonicalizeZodConstraintName`. Chosen for explicitness over matching `Map.get`; `?? null` the map lookup.
- **The `ZOD_*` tables are `Object.freeze`d** at runtime, not just typed `readonly`, and a spec asserts it. Do not deep-freeze entries with a module-level loop — a bare statement conflicts with `sideEffects: false` and a bundler may drop it.
- **A table of zod names is checked against zod's own declarations**, so a name zod does not have is a type error.
  The types (`ZodMethodName`, `ZodMiniMethodName`, `ZodExportName`, `ZodCoreExportName`, `ZodIsoMemberName`) come from `@eslint-zod/zod-api`, a private types-only package, and are used in utils and the plugins alike.
  They must never reach published declarations, so an exported table keeps `ReadonlyArray<string>` and checks its entries with a type argument: `Object.freeze<ReadonlyArray<ZodMethodName>>([…])`.
  A lookup does the same, since it is queried with any string: `const X: ReadonlySet<string> = new Set<ZodExportName>([…])`, or `ReadonlyMap` and `new Map<…>`.
  A module-local list that is only iterated or spread takes the annotation directly (`ReadonlyArray<ZodExportName>`); name the literal part of a mixed table that way and spread it.
  `as const satisfies` is for a list whose literal types are read elsewhere (a derived type, the builder's reachability check), and `'name' satisfies ZodMethodName` for one inline name.
  It caught `preprocess` in `ZOD_TYPE_CHANGING_METHODS`, which no zod schema chains.
- **The root barrel exports only what the plugins import.** The package is internal, so breaking changes are free: a helper used only inside `packages/utils/src/` is imported by relative path, and a root export goes when its last plugin consumer does.

`ZOD_STRING_FORMAT_METHODS` — deprecated `z.string().<format>()` methods paired with the top-level factory replacing each. Read two ways: as a migration (`prefer-top-level-string-formats`) and as canonicalization (`no-conflicting-checks`).

Rule metadata (name, `meta`, `defaultOptions`) lives entirely per-plugin. When a rule's `create` logic is identical across plugins and differs only by import scope, extract a `build*Create(scope)` factory into `packages/utils/src/rule-builders/<rule-name>.ts` and import it in each plugin from `@eslint-zod/utils/rule-builders/<rule-name>` — the wildcard exports entry needs no per-file update.

A rule built from a builder passes no type arguments to `createZodPluginRule`:
options and message ids are inferred from the builder's `create`, so a missing message or a wrong default is a type error.
The builder exports its options interface only so that inferred type can be named in declaration output.

When part of a shared rule's behavior is genuinely plugin-specific (i.e. it cannot be expressed through the shared constraint list), the rule builder defines the contract: it exports the options interface / function signature from the builder module, and each plugin implements that interface with its own behavior — plugins never fork or duplicate the shared logic itself. Prefer eliminating the custom part first (e.g. `prefer-tuple-over-array-length` used a `findLengthConstraint` strategy until `ZodSchema#constraints` made it unnecessary); reach for an exported contract only when a real per-plugin difference remains.

### Rule patterns

A rule builder is keyed to one rule name and exists to share logic _between plugins_. When two or more rules have the same shape and differ only in the names they mention — a deprecated method, a factory to prefer — that shape belongs in `packages/utils/src/rule-patterns/` instead, even when all its callers live in one plugin. Sharing across plugins is not a requirement there; six patterns currently back thirteen `eslint-plugin-zod` rules and four `eslint-plugin-zod-mini` ones.

Do not extract a pattern when the rules differ in their _fix strategy_ rather than in names — `no-number-schema-with-step` (rename the property) and `no-number-schema-with-safe` (replace a run of methods) look alike but would need two implementations behind one switch, which dedupes nothing.

### TypeScript resolution

Each package has a `@eslint-zod/source` custom export condition pointing to its `.ts` source. `tsconfig.base.json` sets `customConditions: ["@eslint-zod/source"]`, so any tool that creates a TypeScript program from a tsconfig that extends the base (IDE language server, `@typescript-eslint/parser`) resolves `@eslint-zod/utils` to its `.ts` source without a prior build.

**Two TypeScript versions are installed**, as typescript-eslint does in its own repo:

- `@typescript/native` is TypeScript 7.1. It provides `tsc`, ESLint reads types from it, and tsdown builds the declarations with it (`tsgo.moduleUrl`).
- `typescript` is TypeScript 6, through `@typescript/typescript6`, whose binary is `tsc6`.
  It is installed only because typescript-eslint requires it as a peer.

A package that declares `@typescript/native` must declare `typescript` too:
otherwise pnpm takes 7.1 as the `typescript` peer, and typescript-eslint throws when loaded.

**One `tsconfig.json` per package/plugin**, used by both `tsc -b` and ESLint. It has `composite: true`, `outDir`, and `references` to other workspace packages for correct incremental build ordering.
The root one includes the root `.ts` files and `scripts/`, and references every package.

`eslint.config.js` sets `projectService` with typescript-eslint's experimental `tsgo` backend, which does not support `parserOptions.project`.
It finds the `tsconfig.json` nearest to each file, so a `.ts` file no `tsconfig.json` includes is a parsing error.
The default `include` skips dotfiles, so give a config file a name without a leading dot.

### Linter independence

`eslint` is an optional peer, so the plugins must load — and type-check — without it (the oxlint-only install).
Published code imports one typescript-eslint package: `@typescript-eslint/types`, for the AST types and `AST_NODE_TYPES`.
It has no dependencies and no peers, whereas `@typescript-eslint/utils` requires both `eslint` and `typescript`.

Everything else is local to `@eslint-zod/utils`:

- `rule-types.ts` declares the slice of the rule API the rules read (`RuleContext`, `RuleListener`, `RuleFixer`, `SourceCode`, `Scope`, …).
  The types are structural, so ESLint's and typescript-eslint's own objects are assignable to them.
  It is published as `@eslint-zod/utils/rule-types`, with its own exports-map and tsdown entry.
- `createPluginMeta(packageJSONURL)` gives a plugin its name, version and rule factory in one call; that call is all a plugin's `src/meta.ts` holds.
  The factory comes from `createRuleCreator(getRuleURL)`, which sets the docs URL and merges the user's options over `defaultOptions`.
- A plugin's `src/index.ts` registers its rules with `indexRulesByName([...])` and builds each config with `createPluginConfig`.
  Both return `eslint`-free types (`CompatiblePlugin`, `CompatibleConfig`), so each plugin keeps its own `satisfies ESLint.Plugin` and `satisfies Linter.Config` checks.
  Its declarations import those types from `@eslint-zod/utils`.
- `json-schema.ts` vendors typescript-eslint's JSON Schema types for `meta.schema`.
  A looser type there is the one thing its `RuleTester` rejects in a rule module, so the specs stop type-checking if the copy drifts.
- `findVariable` is a local scope walk, with which `getExportText` skips an import shadowed where a fixer writes; a scope definition's kind is compared as a string literal (`definition.type === 'ImportBinding'`).

Two rules for `rule-types.ts`:

- **Add a member only when a rule needs it.** Each one is a claim that every supported linter provides it.
- **Declare members as properties, not methods.** Methods are compared bivariantly, which would hide a signature that does not match the linter's.

A `no-restricted-imports` entry in `eslint.config.js` enforces all this.
No workspace package depends on `@typescript-eslint/utils` directly.
Beyond the types package, only `@typescript-eslint/rule-tester` is used, by the specs and `@eslint-zod/tooling`.

## zod vs zod/mini API differences

This is the most important thing to know when working on `eslint-plugin-zod-mini` rules.

**`zod` (full)** — validation methods are chained:

```ts
z.string().min(1).max(10).optional().describe('desc').meta({ description: 'desc' });
```

**`zod/mini`** — validation methods are standalone `$ZodCheck` functions passed to `.check()`:

```ts
z.string().check(z.minLength(1), z.maxLength(10));
z.optional(z.string());
z.string().check(z.refine(() => true));
z.string().check(z.describe('desc')); // z.describe is a standalone call
z.string().check(z.meta({ description: 'desc' }));
```

Methods that ARE chained in `zod/mini`: `check()` and its alias `with()`, `brand()`, `clone()`, `register()`, `apply()`, `parse()`, `safeParse()`, `parseAsync()`, `safeParseAsync()`.

**Never mix the two styles.** Chained validation methods belong to `zod`; standalone `$ZodCheck` calls inside `.check(...)` belong to `zod/mini` (`zod`'s `.check()` does accept `$ZodCheck` calls, but the chained method is its idiom and the only one `eslint-plugin-zod` targets; `zod/mini`'s checks are type-specific: `z.minLength`/`z.maxLength` for strings & arrays, `z.gte`/`z.lte` for numbers, `z.minSize`/`z.maxSize` for sets & maps — there is no `z.min`/`z.max`). Code such as `z.string().check(z.minLength(1))` (`zod`), `z.array(x).min(2).check(z.maxLength(2))` (mixed), or `z.string().check(z.min(2))` (`zod/mini`) must never appear in specs, docs, changesets, or examples. Shared utilities may handle both constraint origins so one rule builder serves both plugins, but each plugin's specs and docs exercise only its own style.

### Consequence for rule authoring

Rules that look for chained methods (`schema.methods`) work correctly in both plugins because `visitSchemas` visits every chain,
including one in argument position: `z.refine(fn)` inside `.check(z.refine(fn))` is a chain of its own.

A rule on a name both styles use, such as `prefer-meta`, searches `schema.calls`, which holds the factory too:
`.describe()` is a method in `zod`, and `z.describe()` the factory of its own chain in `zod/mini`.
A builder whose logic must still tell the styles apart takes an `api` argument, as `prefer-validate` does.

## Shared rules between plugins

A rule is shared when the same file name exists in both plugins' `src/rules/` (the list is derived from the filesystem, not maintained here). When updating any shared rule, its counterpart's docs, specs, and metadata must change in the same PR — follow the **`sync-zod-mini` skill** (`.agents/skills/sync-zod-mini/SKILL.md`), which has the zod → zod/mini translation table, the per-file sync checklist, and the cross-contamination greps.

`eslint-plugin-zod-core` additionally shares `consistent-import`, `consistent-schema-output-type-style`, `no-duplicate-union-members` and `prefer-validate` (built from the same rule builders with `zodCoreImportScope`). When updating any of those rules, keep the core counterpart's docs and specs in sync too, adapting examples to `zod/v4/core` imports.
`zod/v4/core` has no `union`/`enum` factories, only `_union(Class, members)` and friends, so `no-duplicate-union-members` reads each factory's member list at the index its table gives.
Core's `consistent-import` offers only the `namespace` syntax: `named` means `import { z }`, and `zod/v4/core` has no `z` export.
`default` is offered by `eslint-plugin-zod` only: `zod/mini`, `zod/v4-mini` and `zod/v4/core` have no default export.

## Quality expectations

Every change must be properly tested and documented:

- Add or update specs to cover the new or modified behavior. A CI job runs `pnpm test:coverage`; the thresholds in `vitest.config.ts` are no-regression floors pinned just below the measured baseline. If a change drops coverage below them, add the missing specs — never lower a threshold to make the build pass.
- Update rule docs (`docs/rules/*.md`) when rule behavior changes; run `pnpm build:docs` from the plugin directory afterward
- Update package READMEs when public API changes. In particular, `packages/utils/README.md` lists **every** public export — its root exports and its `rule-builders/*` subpaths — and must be kept in sync whenever `@eslint-zod/utils` gains, renames, or removes an export (a new rule builder, a new helper/constant, a new exported contract type). It is not auto-generated; nothing fails the build if it drifts, so update it by hand in the same change.
- Update this file when architecture, utilities, or conventions change
- Add a changeset for every user-facing change (see **Changesets** below)

## Code style

Comments are short — one line where one line does. A rule builder or pattern gets a JSDoc block of a few lines saying what it does and when it bails; everything else is a single line explaining a non-obvious decision. Do not restate what the code says, do not narrate each branch, and do not carry a design discussion in the source — that belongs in the rule doc or the changeset.

When a comment does need a second line, break it at a full stop where you can, otherwise at a comma, colon, semicolon or dash, so each line is a whole clause. Never wrap mid-phrase to fill the column. The same applies to prose in Markdown (rule docs, proposals, changesets, this file): Prettier leaves those line breaks alone, so they are a style choice, and the choice is to break at punctuation or not at all.
When a clause will not fit, shorten the sentence rather than accepting either a mid-phrase break or a 150-character line.

## Ecosystem conventions

For questions about ESLint plugin conventions rather than about this codebase — what a config name means, what belongs in `all`, how a rule should be named — follow what typescript-eslint does instead of deriving a repo-specific policy. Users arrive with that mental model already installed, and diverging from it costs them for no gain.

Verify from the installed package rather than from memory:

```bash
# what `all` actually contains, and what it omits
P=$(dirname "$(find node_modules/.pnpm -maxdepth 5 -path '*@typescript-eslint/eslint-plugin/package.json' | head -1)")
node -e "
const p = require('$PWD/$P/dist/index.js');
const all = require('$PWD/$P/dist/configs/eslintrc/all.js').rules;
const rules = Object.keys(p.rules);
const inAll = Object.keys(all).filter((r) => r.startsWith('@typescript-eslint/'));
console.log('rules', rules.length, '| in all', inAll.length, '| deprecated', rules.filter((r) => p.rules[r].meta.deprecated).length);
"
# → rules 134 | in all 125 | deprecated 9
```

Filter to `@typescript-eslint/`-prefixed keys as above: `all.rules` also carries 24 core rules set to `'off'` (the base rules of the extension rules), so a bare `Object.keys(all).length` reads 149 and looks like more rules than the plugin has.

Two conclusions already drawn this way, so they need no re-deriving:

- **`all` means every non-deprecated rule, with no conflict-based carve-outs.** typescript-eslint's `all` is machine-generated and holds 125 of its 134 rules; the 9 exclusions are exactly its deprecated ones. Two rules that overlap both belong in `all` — document the overlap in each rule's docs and keep the overlapping one out of every curated config instead.
- **Rules are named `prefer-<preferred>-over-<replaced>`**, with the subject named in every member of a family (`prefer-tuple-over-array-length`, `prefer-string-length-over-min-max`) so the rule list reads without opening docs. Qualify the subject even where it is technically unambiguous — a family that qualifies some members and not others has to be explained.

## Changesets

This repo uses [Changesets](https://github.com/changesets/changesets) for versioning. Every feature, fix, or breaking change that affects a published package requires a changeset file.

**Create a changeset** by adding a file to `.changeset/<adjective-noun-verb>.md` (three hyphenated random words, e.g. `noble-shoes-swim.md`):

```md
---
'<package-name>': minor
---

<summary of the change>
```

**Bump type:**

- `major` — breaking change (removes or renames a public API, changes rule behavior incompatibly)
- `minor` — new feature (new rule, new export, new option)
- `patch` — bug fix or non-breaking improvement

**One changeset per change, listing every package it touches.** A changeset takes several packages in its front matter, so one user-facing change is one file — a shared rule lands as a single changeset naming `eslint-plugin-zod`, `eslint-plugin-zod-mini` and `@eslint-zod/utils`, not three. Split into separate files only when the same PR carries genuinely unrelated changes, or when one package needs a different bump type from another.

**Summary style:** a conventional-commits title (`feat:`, `fix:`, `refactor:`, as `pnpm lint:changesets` checks) plus **at most one short sentence** of context — these become changelog entries, not documentation, so the rule doc carries the detail. One summary is shared by every package in the file, so write it in terms that hold for all of them: name the behavior, not the internal that implements it.

## Releasing

Releases use Changesets and npm staged publishing: <https://marcalexiei.github.io/contribute/release-npm-staged-publishing.html>

## Adding a new rule

Follow the **`add-rule` skill** (`.agents/skills/add-rule/SKILL.md`) — it covers the full inventory: rule builder or rule pattern, per-plugin rule file, specs, index wiring, docs, changesets, and verification.

## Docs generation

`eslint-doc-generator` is configured per-plugin (`eslint-doc-generator.config.ts` in each plugin directory). It does not traverse past `package.json` boundaries, so a root-level config alone is not sufficient — each plugin's file only re-exports the shared config from `@eslint-zod/tooling/eslint-doc-generator`. The root README is a hand-maintained monorepo overview — it has no auto-generated sections.

### Rule doc layout

Every `docs/rules/<rule-name>.md` follows the same section order after the auto-generated header (see `array-style.md` as reference):

1. `## Rule Details` — what the rule does and any analysis limits
2. `## Why?` — optional motivation
3. `## Options` — only for rules with options; omit the section entirely when the rule has none. The auto-generated options list comes first, followed by per-option explanations, defaults, and configuration examples. **Never place `## Options` before `## Rule Details` or at the bottom of the file.**
4. `## Examples` — `### ❌ Invalid` then `### ✅ Valid`
5. Optional rule-specific sections — `## Autofix Behavior`, `## Limitations`, `## Conflict with …`
6. `## When Not To Use It` — optional
7. `## Further Reading`

## Published-artifact checks

`pnpm lint:publish` runs `attw --pack . --profile esm-only` in each of the four published packages, checking that the `exports` map resolves types correctly under node16 (ESM) and bundler. The packages are ESM-only (#289): CJS consumers load them through Node's `require(esm)`, which is why `engines` starts at 20.19 / 22.12. It inspects the `pnpm pack` tarball, so it needs `dist` — that is why the script is separate from `pnpm lint` and why CI runs it after the build step.

It then runs `pnpm lint:dts` (`scripts/lint-dts.ts`), which fails if a published `.d.mts` imports from `@eslint-zod/zod-api` or contains an `any` type.
A `zod-api` type written out in an exported declaration builds without an error, so this is the only check that catches it.
An inferred one is expanded to its literal names, which no check reports.

`tsc -b` emits its declarations into `dist/ts`, which every `files` field excludes (`!dist/ts`),
so a typecheck before packing does not change the tarball.

`publint` was evaluated alongside it and left out for now.

## Git hooks

[Lefthook](https://lefthook.dev) (`lefthook.yml`), installed by the root `prepare` script on `pnpm install`. `pre-commit` runs Prettier and ESLint over the staged files and restages the fixes; `pre-push` runs `typecheck` and `test`. The build, the docs check and the published-artifact checks stay in CI — they need a current `dist`.

`lefthook` needs its postinstall to place the platform binary, so it is listed in `allowBuilds` in `pnpm-workspace.yaml`; without that, `pnpm exec` fails outright and takes the hooks with it.

## Knip

One intentional suppression in `knip.config.ts`:

- `ignoreDependencies: ['eslint']` per plugin — `eslint` is an optional peer referenced only for `satisfies` type checks in `src/index.ts`, not a real devDependency.
