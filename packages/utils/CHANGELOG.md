# @eslint-zod/utils

## 9.1.0

### ✨ Features

- Report `.optional()` with `.default()` on an imported schema in `no-optional-and-default-together` ([#683](https://github.com/marcalexiei/eslint-zod/pull/683) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- Recognize coerced schemas in check, readonly, and exact length rules ([#714](https://github.com/marcalexiei/eslint-zod/pull/714) by [@akzarma](https://github.com/akzarma))

- Accept schema methods called on an import in `no-dynamic-schema-value` ([#683](https://github.com/marcalexiei/eslint-zod/pull/683) by [@marcalexiei](https://github.com/marcalexiei))

## 9.0.4

### 🐛 Fixes

- Type the `rules` of the configs so that an Oxlint config accepts them without a spread ([#681](https://github.com/marcalexiei/eslint-zod/pull/681) by [@marcalexiei](https://github.com/marcalexiei))

## 9.0.3

### 🐛 Fixes

- Skip the `prefer-tuple-over-array-length` autofix for more elements that accept `undefined` ([#679](https://github.com/marcalexiei/eslint-zod/pull/679) by [@marcalexiei](https://github.com/marcalexiei))

  These include conditionals, object members, codecs and literals.

- Recognize the `z.iban()` string format ([#676](https://github.com/marcalexiei/eslint-zod/pull/676) by [@marcalexiei](https://github.com/marcalexiei))

- Skip the `prefer-tuple-over-array-length` autofix when the element accepts `undefined` ([#678](https://github.com/marcalexiei/eslint-zod/pull/678) by [@leoschifrin](https://github.com/leoschifrin))

## 9.0.2

### 🐛 Fixes

- Skip the `prefer-tuple-over-array-length` autofix when copies of the element may not build the same schema, such as one registering a metadata `id`. ([#668](https://github.com/marcalexiei/eslint-zod/pull/668) by [@marcalexiei](https://github.com/marcalexiei))

## 9.0.1

### 🐛 Fixes

- Keep the `prefer-strict-object` and `prefer-loose-object` autofix valid when `satisfies` or `as` follows the modifier. ([#663](https://github.com/marcalexiei/eslint-zod/pull/663) by [@sikhunit10](https://github.com/sikhunit10))

## 9.0.0

### 💥 Breaking changes

- `createTracker` requires `settings`, the rule's `context.settings`, and `ConsistentImportSourceOptions` is no longer generic. ([#658](https://github.com/marcalexiei/eslint-zod/pull/658) by [@marcalexiei](https://github.com/marcalexiei))

### ✨ Features

- Export `getZodMetadataKeys`. ([#658](https://github.com/marcalexiei/eslint-zod/pull/658) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- Recognize `.openapi()` from `@hono/zod-openapi` and `zod-to-openapi` as a metadata method. ([#658](https://github.com/marcalexiei/eslint-zod/pull/658) by [@marcalexiei](https://github.com/marcalexiei))

## 8.0.0

### 💥 Breaking changes

- Replace the `no-unknown-schema` and `no-promise-schema` rule builders with the `forbidden-schema-factory` rule pattern. ([#652](https://github.com/marcalexiei/eslint-zod/pull/652) by [@marcalexiei](https://github.com/marcalexiei))

- Remove `getZodSchemaBaseType` and the tracker's `isZodImportName` from the public API, and add the tracker's `getZodSchemaChainEnd`. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- Export `ZOD_RECORD_FACTORY_NAMES` in place of `ZOD_MUTATING_CHECK_NAMES`, and simplify the options of several rule builders and patterns. ([#649](https://github.com/marcalexiei/eslint-zod/pull/649) by [@marcalexiei](https://github.com/marcalexiei))

### ✨ Features

- Export `findVariable`. ([#655](https://github.com/marcalexiei/eslint-zod/pull/655) by [@abrahamguo](https://github.com/abrahamguo))

- Check a chain continuing from a local schema variable in more `problem` rules, such as `no-conflicting-checks` and `no-duplicate-schema-methods`. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))
  This analysis is complex, so please [report any wrong result](https://github.com/marcalexiei/eslint-zod/issues/new?template=bug.yml).

- Add `createPluginConfig`, `indexRulesByName` and the `CompatibleConfig` and `CompatiblePlugin` types for the plugins' index. ([#653](https://github.com/marcalexiei/eslint-zod/pull/653) by [@marcalexiei](https://github.com/marcalexiei))

- Add the `prefer-meta` rule builder. ([#651](https://github.com/marcalexiei/eslint-zod/pull/651) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **no-duplicate-schema-methods:** Stop reporting `.partial()` and `.required()` repeated after keys were added. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

- Stop treating a call through a variable key (`z[name]()`, `z.string()[name]()`) as a zod schema, instead of reading the variable as a method name. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- Stop reporting methods called on a parse result, and follow a schema variable that shares its name with its type. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta-last:** Stop reporting calls chained after a parse on a schema property (`z.object({…}).shape.a.parse(x).meta({}).trim()`). ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Stop reporting string methods repeated on a property of a parsed value. ([#643](https://github.com/marcalexiei/eslint-zod/pull/643) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Compare an argument behind a non-null assertion (`keys!`) like one behind `as` or `satisfies`. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- Read a key or member written as a template literal without expressions (``[`message`]``) like its string spelling. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop reporting a string's minimum and maximum length across a mutating check, which zod now accepts. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

## 7.1.0

### ✨ Features

- Add `no-duplicate-union-members` to `eslint-plugin-zod-core`, reporting a member repeated in `_union()`, `_discriminatedUnion()`, `_enum()` or `_literal([...])`. ([#618](https://github.com/marcalexiei/eslint-zod/pull/618) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Report a repeated `trim`, `toLowerCase`, `toUpperCase`, `normalize` or `describe` check argument in zod/mini. ([#623](https://github.com/marcalexiei/eslint-zod/pull/623) by [@marcalexiei](https://github.com/marcalexiei))
  The message now reads `` `<name>()` is applied more than once in this schema chain``.

- Add `no-duplicate-union-members` rule, reporting a member repeated in `z.union()`, `z.discriminatedUnion()`, `z.enum()` or `z.literal([...])`. ([#617](https://github.com/marcalexiei/eslint-zod/pull/617) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **no-unnecessary-readonly:** Offer a suggestion instead of an autofix, since removing `readonly` drops `readOnly` from generated JSON Schema. ([#628](https://github.com/marcalexiei/eslint-zod/pull/628) by [@marcalexiei](https://github.com/marcalexiei))

- Stop carrying checks past a method that returns another schema. ([#626](https://github.com/marcalexiei/eslint-zod/pull/626) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Stop reporting repeats that still affect the result, such as a validator after a rewrite or a second `brand()`. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

- Stop reporting a repeat when a value rewrite or a variable passed to `meta()` may have undone the earlier call. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

- **no-unnecessary-readonly:** Keep `readonly` on a date schema and around `default` or `catch`, where it still freezes the value. ([#628](https://github.com/marcalexiei/eslint-zod/pull/628) by [@marcalexiei](https://github.com/marcalexiei))

- Withhold autofixes when later code depends on the replaced schema or the fix would restore dropped metadata. ([#627](https://github.com/marcalexiei/eslint-zod/pull/627) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Report wrappers repeated across their opposite, and skip repeats a later `.unwrap()` needs. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Compare the checks before a type-changing method, reporting that they conflict rather than that the schema can never match. ([#626](https://github.com/marcalexiei/eslint-zod/pull/626) by [@marcalexiei](https://github.com/marcalexiei))

- Stop treating methods called on a parsed value as schema checks in `no-duplicate-schema-methods` and `no-conflicting-checks`. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

## 7.0.0

### 💥 Breaking changes

- The root entry exports only what the plugins import, and `findParentSchemaMatchingCondition` is removed. ([#608](https://github.com/marcalexiei/eslint-zod/pull/608) by [@marcalexiei](https://github.com/marcalexiei))

### ✨ Features

- Follow `let` and `var` bindings that are never reassigned, as `const` bindings already are ([#601](https://github.com/marcalexiei/eslint-zod/pull/601) by [@marcalexiei](https://github.com/marcalexiei))

  Rules that read a schema or value through a variable now report the same code whichever keyword declares it.

- Add `consistent-object-property-key-style` rule ([#612](https://github.com/marcalexiei/eslint-zod/pull/612) by [@xct007](https://github.com/xct007))

  Off by default: the rule is in `all` only.

- Report the deprecated number methods and properties on `z.coerce.number()`, and add `getZodSchemaFactoryName` ([#607](https://github.com/marcalexiei/eslint-zod/pull/607) by [@marcalexiei](https://github.com/marcalexiei))

- Report the deprecated number methods and properties on `z.int()`, `z.float32()` and the other number sub-types, as on `z.number()` ([#606](https://github.com/marcalexiei/eslint-zod/pull/606) by [@marcalexiei](https://github.com/marcalexiei))

- Add `no-reshape-on-refined-object` rule ([#600](https://github.com/marcalexiei/eslint-zod/pull/600) by [@marcalexiei](https://github.com/marcalexiei))

  It reports reshaping calls that zod throws on once an object schema has a refinement.

### 🐛 Fixes

- Follow a schema variable whose initializer carries `as`, `satisfies` or `!` in `prefer-validate` ([#614](https://github.com/marcalexiei/eslint-zod/pull/614) by [@marcalexiei](https://github.com/marcalexiei))

## 6.4.0

### ✨ Features

- **utils:** Add `tracker.resolveZodSchema(node)` and a `localSchemas` option to `createSchemaVisitor`, so rules can follow `const` bindings to a schema. ([#583](https://github.com/marcalexiei/eslint-zod/pull/583) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **no-dynamic-schema-value:** Accept a schema built from a local `const` and a member access on a static value, and report parse results. ([#584](https://github.com/marcalexiei/eslint-zod/pull/584) by [@marcalexiei](https://github.com/marcalexiei))

- Report `isOptional`, `isNullable`, `isInt` and `isFinite` on a schema bound to a `const`. ([#585](https://github.com/marcalexiei/eslint-zod/pull/585) by [@marcalexiei](https://github.com/marcalexiei))

## 6.3.0

### ✨ Features

- Make an unreachable `buildNoDuplicateSchemaMethodsCreate` exclusion a type error ([#574](https://github.com/marcalexiei/eslint-zod/pull/574) by [@abrahamguo](https://github.com/abrahamguo))

  Also exports the `ZodTypeChangingMethod` and `NoDuplicateSchemaMethodsExclusions` types.

### 🐛 Fixes

- Drop unreachable type-changing method entries; no rule's behavior changes ([#571](https://github.com/marcalexiei/eslint-zod/pull/571) by [@abrahamguo](https://github.com/abrahamguo))

### ♻️ Refactors

- Check zod name tables against zod's own declarations; no rule's behavior changes ([#570](https://github.com/marcalexiei/eslint-zod/pull/570) by [@abrahamguo](https://github.com/abrahamguo))

## 6.2.0

### ✨ Features

- **consistent-import:** Add the `default` syntax (`import z from 'zod'`) ([#566](https://github.com/marcalexiei/eslint-zod/pull/566) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **consistent-import:** The autofix no longer breaks code nor drops comments, and imports inside `declare module` blocks are checked on their own ([#566](https://github.com/marcalexiei/eslint-zod/pull/566) by [@marcalexiei](https://github.com/marcalexiei))

## 6.1.0

**Installing this package no longer pulls in `eslint`.**
It no longer depends on `@typescript-eslint/utils` ([#560](https://github.com/marcalexiei/eslint-zod/pull/560)), whose required `eslint` and `typescript` peers were installed along with it.
Its only typescript-eslint dependency is now `@typescript-eslint/types`, which has none.

### ✨ Features

- Export the options types of the shared rule builders ([#504](https://github.com/marcalexiei/eslint-zod/pull/504) by [@marcalexiei](https://github.com/marcalexiei))

- Add `hasCommentInRange` ([#524](https://github.com/marcalexiei/eslint-zod/pull/524) by [@marcalexiei](https://github.com/marcalexiei))

- Add `hasParenthesizedReceiver` ([#513](https://github.com/marcalexiei/eslint-zod/pull/513) by [@marcalexiei](https://github.com/marcalexiei))

- Add the `findZodChainedMethod` tracker method ([#507](https://github.com/marcalexiei/eslint-zod/pull/507) by [@marcalexiei](https://github.com/marcalexiei))

- Add `member` to the items of `collectZodChainMethods` ([#506](https://github.com/marcalexiei/eslint-zod/pull/506) by [@marcalexiei](https://github.com/marcalexiei))

- Add `createRuleCreator`, `createPluginMeta` and the `@eslint-zod/utils/rule-types` entry, replacing the `@typescript-eslint/utils` dependency ([#560](https://github.com/marcalexiei/eslint-zod/pull/560) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- Detect a schema chain that ends in a property access ([#531](https://github.com/marcalexiei/eslint-zod/pull/531) by [@marcalexiei](https://github.com/marcalexiei))

- Stop crashing on a factory call that shares a method's name ([#505](https://github.com/marcalexiei/eslint-zod/pull/505) by [@marcalexiei](https://github.com/marcalexiei))

- Withhold more fixes that would drop a comment ([#548](https://github.com/marcalexiei/eslint-zod/pull/548) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop comparing checks across a mutating check ([#529](https://github.com/marcalexiei/eslint-zod/pull/529) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop crashing on a zero bigint divisor ([#512](https://github.com/marcalexiei/eslint-zod/pull/512) by [@marcalexiei](https://github.com/marcalexiei))

- **require-error-message:** Handle shorthand, quoted and computed keys ([#522](https://github.com/marcalexiei/eslint-zod/pull/522) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-import:** Avoid false positive and invalid fix on every `import` in a plain JavaScript file ([#503](https://github.com/marcalexiei/eslint-zod/pull/503) by [@andersk](https://github.com/andersk))

- Load without `eslint` installed ([#539](https://github.com/marcalexiei/eslint-zod/pull/539) by [@marcalexiei](https://github.com/marcalexiei))

- Recognise zod factories imported under an alias ([#534](https://github.com/marcalexiei/eslint-zod/pull/534) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-enum-over-literal-union:** Only accept bare `z.literal()` members ([#514](https://github.com/marcalexiei/eslint-zod/pull/514) by [@marcalexiei](https://github.com/marcalexiei))

- Stop two fixes moving a length check ahead of a check that rewrites the value ([#552](https://github.com/marcalexiei/eslint-zod/pull/552) by [@marcalexiei](https://github.com/marcalexiei))

- **no-dynamic-schema-value:** Ignore the input of a chained parse call ([#530](https://github.com/marcalexiei/eslint-zod/pull/530) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-object-schema-type:** Rename the factory in the suggestion ([#541](https://github.com/marcalexiei/eslint-zod/pull/541) by [@marcalexiei](https://github.com/marcalexiei))

- Recognise `.slugify()`, `.with()` and the `minimum` / `maximum` checks ([#515](https://github.com/marcalexiei/eslint-zod/pull/515) by [@marcalexiei](https://github.com/marcalexiei))

- Treat `toJSONSchema()`, `isOptional()`, `isNullable()` and `apply()` as ending a schema chain ([#550](https://github.com/marcalexiei/eslint-zod/pull/550) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-tuple-over-array-length:** Guard the fix against unsafe rewrites ([#518](https://github.com/marcalexiei/eslint-zod/pull/518) by [@marcalexiei](https://github.com/marcalexiei))

- Stop the top-level factory fix dropping arguments or reordering ([#516](https://github.com/marcalexiei/eslint-zod/pull/516) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop comparing across a callback check or past a mutated literal ([#553](https://github.com/marcalexiei/eslint-zod/pull/553) by [@marcalexiei](https://github.com/marcalexiei))

- **schema-error-property-style:** Check the `refine()` / `custom()` call itself ([#528](https://github.com/marcalexiei/eslint-zod/pull/528) by [@marcalexiei](https://github.com/marcalexiei))

- **no-throw-in-refine:** Check every `.refine()` and more statement kinds ([#532](https://github.com/marcalexiei/eslint-zod/pull/532) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-import:** Drop the `named` syntax from `eslint-plugin-zod-core`, whose fix imported a `z` that `zod/v4/core` does not export ([#559](https://github.com/marcalexiei/eslint-zod/pull/559) by [@abrahamguo](https://github.com/abrahamguo))

- **no-conflicting-checks:** Analyse negative bounds and `z.iso.*()` factories ([#533](https://github.com/marcalexiei/eslint-zod/pull/533) by [@marcalexiei](https://github.com/marcalexiei))

- Stop collapsing bounds across a type-changing method or an opaque check ([#517](https://github.com/marcalexiei/eslint-zod/pull/517) by [@marcalexiei](https://github.com/marcalexiei))

- Withhold the top-level factory fix for a second deprecated format or after a `.check()` ([#551](https://github.com/marcalexiei/eslint-zod/pull/551) by [@marcalexiei](https://github.com/marcalexiei))

- `resolveZodImport` ignores a re-declared import binding ([#510](https://github.com/marcalexiei/eslint-zod/pull/510) by [@marcalexiei](https://github.com/marcalexiei))

- **no-any-schema:** Only suggest renaming the `any` factory itself ([#542](https://github.com/marcalexiei/eslint-zod/pull/542) by [@marcalexiei](https://github.com/marcalexiei))

- **require-brand-type-parameter:** Accept a brand named by a value argument ([#525](https://github.com/marcalexiei/eslint-zod/pull/525) by [@marcalexiei](https://github.com/marcalexiei))

- Cover record variants, transform factory keys and `.nonempty()` ([#535](https://github.com/marcalexiei/eslint-zod/pull/535) by [@marcalexiei](https://github.com/marcalexiei))

- Stop unwrapping an argument that needs parentheses or has a comment ([#544](https://github.com/marcalexiei/eslint-zod/pull/544) by [@marcalexiei](https://github.com/marcalexiei))

- Stop judging a chain resumed after a property access by the factory before it ([#547](https://github.com/marcalexiei/eslint-zod/pull/547) by [@marcalexiei](https://github.com/marcalexiei))

- **no-transform-in-record-key:** Read the key of the `record()` call itself ([#527](https://github.com/marcalexiei/eslint-zod/pull/527) by [@marcalexiei](https://github.com/marcalexiei))

- Stop hoisting an object modifier over a method that overrides it ([#520](https://github.com/marcalexiei/eslint-zod/pull/520) by [@marcalexiei](https://github.com/marcalexiei))

- Keep `tsc -b` output out of the published packages ([#538](https://github.com/marcalexiei/eslint-zod/pull/538) by [@marcalexiei](https://github.com/marcalexiei))

## 6.0.1

### 🐛 Fixes

- **consistent-schema-var-name:** Keep the suggested name camelCase when `before` ends in a letter, so `user` becomes `zUser` rather than `zuser`. ([#493](https://github.com/marcalexiei/eslint-zod/pull/493) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-schema-var-name:** Ignore a parse result whose chain continues after a property access, such as `.parse(input).tags.map(fn)`. ([#492](https://github.com/marcalexiei/eslint-zod/pull/492) by [@marcalexiei](https://github.com/marcalexiei))

## 6.0.0

### 💥 Breaking changes

- Publish ESM only and require Node `^20.19 || ^22.12 || >=24`; CommonJS configs still load the package through `require()`, under `.default`. ([#475](https://github.com/marcalexiei/eslint-zod/pull/475) by [@marcalexiei](https://github.com/marcalexiei))

## 5.3.0

### ✨ Features

- Export `ZOD_TYPE_CHANGING_METHODS`, the chained methods that rebuild a schema around another type ([#471](https://github.com/marcalexiei/eslint-zod/pull/471) by [@marcalexiei](https://github.com/marcalexiei))

## 5.2.0

### 🐛 Fixes

- Stop `consistent-schema-var-name` and `no-dynamic-schema-value` reporting top-level helpers such as `z.toJSONSchema()` and `z.prettifyError()` ([#467](https://github.com/marcalexiei/eslint-zod/pull/467) by [@marcalexiei](https://github.com/marcalexiei))

- **no-function-scoped-schema:** Stop reporting top-level helpers that consume a schema, such as `z.toJSONSchema()` and `z.prettifyError()` ([#466](https://github.com/marcalexiei/eslint-zod/pull/466) by [@marcalexiei](https://github.com/marcalexiei))

## 5.1.0

### ✨ Features

- **no-conflicting-checks:** Report content and pattern checks another one already implies ([#463](https://github.com/marcalexiei/eslint-zod/pull/463) by [@marcalexiei](https://github.com/marcalexiei))

## 5.0.1

### ♻️ Refactors

- Share the numeric sub-type name lists between the base-type and immutability tables ([#443](https://github.com/marcalexiei/eslint-zod/pull/443) by [@marcalexiei](https://github.com/marcalexiei))

## 5.0.0

### 💥 Breaking changes

- `createTracker` takes a required `kind` and records only value, type, or both kinds of import ([#439](https://github.com/marcalexiei/eslint-zod/pull/439) by [@marcalexiei](https://github.com/marcalexiei))

### ✨ Features

- Add `no-dynamic-schema-value` rule ([#433](https://github.com/marcalexiei/eslint-zod/pull/433) by [@noahbald](https://github.com/noahbald))

  Flags a non-static argument anywhere in schema expression:

  - a function call result
  - `new`
  - `this`
  - mutable variable

  the criterion `zod-compiler` uses to decide what it can hoist.

  Opt-in, not part of `recommended` config.

- Add `prefer-validate` with suggestions for success-only synchronous and asynchronous parsing ([#435](https://github.com/marcalexiei/eslint-zod/pull/435) by [@ulrichstark](https://github.com/ulrichstark))

- Add `no-function-scoped-schema` rule ([#433](https://github.com/marcalexiei/eslint-zod/pull/433) by [@noahbald](https://github.com/noahbald))

  Flags a schema built inside a function body instead of once at module scope.
  When using `import 'zod/compile'` a per-call schema is rebuilt and recompiled on every call.

  Opt-in, not part of `recommended` config.

## 4.0.0

### 💥 Breaking changes

- `buildNoTransformInRecordKeyCreate` now takes the transform names instead of a `findTransformNode` strategy, and the report points at the offending method or check rather than the whole key schema. ([#421](https://github.com/marcalexiei/eslint-zod/pull/421) by [@marcalexiei](https://github.com/marcalexiei))

## 3.3.0

### ✨ Features

- Recognize `z.creditCard()`, the string format added in zod 4.5 ([#417](https://github.com/marcalexiei/eslint-zod/pull/417) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **consistent-schema-var-name:** Stop reporting `z.validate()` and `z.validateAsync()` results, which are booleans rather than schemas ([#417](https://github.com/marcalexiei/eslint-zod/pull/417) by [@marcalexiei](https://github.com/marcalexiei))

## 3.2.0

### ✨ Features

- Add the `prefer-top-level-factory` rule pattern ([#413](https://github.com/marcalexiei/eslint-zod/pull/413) by [@marcalexiei](https://github.com/marcalexiei))

  `buildPreferTopLevelFactoryCreate(options)` rewrites a deprecated method chained on a factory into the top-level factory that replaces it (`z.string().uuid()` → `z.uuid()`), keeping the methods in between.

## 3.1.0

### ✨ Features

- Add the `collapse-equal-bounds` rule pattern ([#407](https://github.com/marcalexiei/eslint-zod/pull/407) by [@marcalexiei](https://github.com/marcalexiei))

  `buildCollapseEqualBoundsCreate(options)` collapses an equal lower/upper bound pair into the exact check of the same domain (`length`, `size`).

- Add `no-native-enum` and `no-promise-schema` rule builders ([#403](https://github.com/marcalexiei/eslint-zod/pull/403) by [@marcalexiei](https://github.com/marcalexiei))

  `buildNoNativeEnumCreate(scope)` and `buildNoPromiseSchemaCreate(scope)`, one per `rule-builders/` subpath.

### 🧹 Chores

- Migrate to `changesets` v3 ([#404](https://github.com/marcalexiei/eslint-zod/pull/404) by [@marcalexiei](https://github.com/marcalexiei))

  Changelog entries no longer carry a `Thanks @…!` attribution; the pull request and commit links are unchanged.

## 3.0.0

### 💥 Breaking changes

- Replace `createZodSchemaImportTrack(scope)` with `scope.createTracker()` ([#379](https://github.com/marcalexiei/eslint-zod/pull/379) by [@marcalexiei](https://github.com/marcalexiei))

  Migration: `const { trackZodSchemaImports } = createZodSchemaImportTrack(scope)`

  - `trackZodSchemaImports()` becomes `scope.createTracker()`.

  The `ZOD_*` vocabulary tables are now `ReadonlyArray<string>` rather than `Array<string>`, and `ZodImportScope` accepts a `ReadonlyArray<string>` of sources.

- `collectZodChainMethods` returns `[]` instead of a partial chain ([#400](https://github.com/marcalexiei/eslint-zod/pull/400) by [@marcalexiei](https://github.com/marcalexiei))

  When the walk hits a call it cannot name (`z['string']()`), the whole chain is
  dropped rather than truncated, so `chain[0]` is always the factory and `chain[i]`
  always matches `collectZodSchemaConstraints`' `chainIndex`. Rules that index the
  chain must handle the empty case — detection stays permissive.

- Schema detection is reachable only through a tracker ([#379](https://github.com/marcalexiei/eslint-zod/pull/379) by [@marcalexiei](https://github.com/marcalexiei))

  `detectZodSchemaRootNode` and `isZodNumberSchemaCallExpression` are no longer
  root exports — their 2nd and 3rd parameters were the tracker's private import
  maps, which no consumer can obtain. Use `scope.createTracker()`.

  - `isZodNumberSchemaCallExpression` becomes `isZodSchemaOfType(node, schemaType)`
  - the detection result no longer carries `node`: it always returned the node you
    passed in
  - `ZodImportScope`, `ZodSchemaMeta`, `ZodSchemaImportTracker` and `ZodChainItem`
    are now exported — all were already referenced by the public API

### ✨ Features

- Add `canonicalizeZodConstraintName` and `getZodCheckDescriptor` ([#379](https://github.com/marcalexiei/eslint-zod/pull/379) by [@marcalexiei](https://github.com/marcalexiei))

  One source of truth for what a Zod check is called and what it means, so rules no longer keep private spelling tables.
  Also adds `ZOD_STRING_FORMAT_METHODS`.

- Add rule patterns — `@eslint-zod/utils/rule-patterns/*` ([#379](https://github.com/marcalexiei/eslint-zod/pull/379) by [@marcalexiei](https://github.com/marcalexiei))

  Recurring rule shapes parameterized by the names they differ in:

  - `buildDeprecatedSchemaPropertyCreate`
  - `buildDeprecatedSchemaMethodCreate`
  - `buildPreferDedicatedFactoryCreate`

- Add `getZodChainedMethodNames(meta)` ([#400](https://github.com/marcalexiei/eslint-zod/pull/400) by [@marcalexiei](https://github.com/marcalexiei))

  The methods chained onto a schema, factory removed — `meta.methods` includes it
  for a namespace schema but not for a named import, so `methods.includes('safe')`
  also matches `import { number as safe }`.

  Also fixes rule-builder crashes on `z.coerce['boolean']()`, `z.string().refine()`
  and `z.literal()`; restores `prefer-nullish`'s guard against autofixing
  `optional.foo(nullable(1))`; and makes `ZOD_IMMUTABLE_SCHEMA_TYPES` spread
  `ZOD_STRING_FORMAT_NAMES`, which had drifted (`mac` was missing).

- Add `tracker.createSchemaVisitor({ schemaType, onSchema })` ([#382](https://github.com/marcalexiei/eslint-zod/pull/382) by [@marcalexiei](https://github.com/marcalexiei))

  Builds the `{ ImportDeclaration, CallExpression }` visitor a schema rule returns, with detection and the `schemaType` filter applied.
  Replaces the hand-wired preamble, where omitting `ImportDeclaration` silently disabled detection for the whole file.

### 🐛 Fixes

- Declare `types` conditions in the exports map ([#379](https://github.com/marcalexiei/eslint-zod/pull/379) by [@marcalexiei](https://github.com/marcalexiei))

  - collapses the per-builder subpath entries into a `rule-builders/*` wildcard
  - adds `"sideEffects": false`.

- `buildNoAnySchemaCreate` crash on an empty schema chain ([#376](https://github.com/marcalexiei/eslint-zod/pull/376) by [@marcalexiei](https://github.com/marcalexiei))

  The builder destructured the first chain item unconditionally, throwing when a computed factory call produced no walkable chain.

- `buildConsistentImportCreate` generating the same namespace alias for every group ([#376](https://github.com/marcalexiei/eslint-zod/pull/376) by [@marcalexiei](https://github.com/marcalexiei))

  The alias counter was only incremented inside the branch that required it to be non-zero, so it never advanced past `z`.

## 2.5.0

### ✨ Features

- Add `prefer-nullish` rule builder ([#374](https://github.com/marcalexiei/eslint-zod/pull/374) by [@marcalexiei](https://github.com/marcalexiei))

  New `@eslint-zod/utils/rule-builders/prefer-nullish` export: `buildPreferNullishCreate(scope)` detects the redundant optional + nullable combination across both API styles — adjacent chained methods (`zod`) and directly nested wrapper calls (`zod/mini`) — and autofixes it to `nullish`.

## 2.4.0

### ✨ Features

- Add `collectZodSchemaConstraints` tracker helper and `buildZodConstraintsRemoveFix` fixer ([#369](https://github.com/marcalexiei/eslint-zod/pull/369) by [@marcalexiei](https://github.com/marcalexiei))

  `collectZodSchemaConstraints(node)` flattens a schema chain into a normalized `ZodSchemaConstraint` list covering both API styles,
  chained methods (`zod`) and `.check(...)` arguments (`zod/mini`) — so shared rule builders navigate a schema's checks through one surface.

  `buildZodConstraintsRemoveFix` builds the fixes that remove constraints of either origin, deleting a `.check(...)` call only when every one of its arguments is targeted.

- Add `no-unnecessary-readonly` rule builder ([#370](https://github.com/marcalexiei/eslint-zod/pull/370) by [@marcalexiei](https://github.com/marcalexiei))

  New `@eslint-zod/utils/rule-builders/no-unnecessary-readonly` export:

  `buildNoUnnecessaryReadonlyCreate(scope)` detects the chained `.readonly()` (`zod`) and the `z.readonly(...)` wrapper (`zod/mini`) with the same logic.

  The package root also gains `buildZodWrapperUnwrapFix` (replace a single-argument wrapper call with its argument) and `ZOD_IMMUTABLE_SCHEMA_TYPES`
  (schema factories whose output is already immutable).

- Add `no-conflicting-checks` rule builder and `getZodSchemaBaseType` ([#373](https://github.com/marcalexiei/eslint-zod/pull/373) by [@marcalexiei](https://github.com/marcalexiei))

  New `@eslint-zod/utils/rule-builders/no-conflicting-checks` export:

  `buildNoConflictingChecksCreate(scope)` analyzes a schema's checks (via `collectZodSchemaConstraints`, both API styles) for impossible, redundant/confusing, and type-inapplicable combinations. The module also exports the `NoConflictingChecksOptions` and `NoConflictingChecksMessageIds` contracts.

  The package root gains `getZodSchemaBaseType` (schema factory name → base type category) and `ZOD_STRING_FORMAT_NAMES` (the top-level string-format factory names).

- Add `prefer-tuple-over-array-length` rule builder ([#364](https://github.com/marcalexiei/eslint-zod/pull/364) by [@marcalexiei](https://github.com/marcalexiei))

  New `@eslint-zod/utils/rule-builders/prefer-tuple-over-array-length` export.

  `buildPreferTupleOverArrayLengthCreate(scope)` owns the whole rule — length-constraint detection via `collectZodSchemaConstraints` (both API styles), the `z.tuple([...])` autofix, and reporting. Plugins only supply their import scope.

## 2.3.0

### ✨ Features

- Add `no-coerce-boolean` rule builder ([#342](https://github.com/marcalexiei/eslint-zod/pull/342) by [@marcalexiei](https://github.com/marcalexiei))

  New `@eslint-zod/utils/rule-builders/no-coerce-boolean` export exposing `buildNoCoerceBooleanCreate(scope)`, which flags `z.coerce.boolean()` and suggests `z.stringbool()`.

## 2.2.0

### ✨ Features

- Add `no-duplicate-schema-methods` rule builder ([#339](https://github.com/marcalexiei/eslint-zod/pull/339) by [@marcalexiei](https://github.com/marcalexiei))

  Exposes `buildNoDuplicateSchemaMethodsCreate(scope, excludedMethods)` from `@eslint-zod/utils/rule-builders/no-duplicate-schema-methods`.
  The builder reports a method called more than once in a single schema chain, skipping any method name passed in `excludedMethods`.

## 2.1.2

### 🧹 Chores

- Use GitHub env for OIDC publishing ([#327](https://github.com/marcalexiei/eslint-zod/pull/327) by [@marcalexiei](https://github.com/marcalexiei))

## 2.1.1

### 🐛 Fixes

- **consistent-schema-var-name:** Refine prefix/suffix handling ([#325](https://github.com/marcalexiei/eslint-zod/pull/325) by [@toto6038](https://github.com/toto6038))

  accept a bare token matching either affix case-insensitively when only one side is configured, and use the configured affix casing in rename suggestions

## 2.1.0

### ✨ Features

- Add `no-throw-in-refine` rule builder ([#318](https://github.com/marcalexiei/eslint-zod/pull/318) by [@nimaebra](https://github.com/nimaebra))

- **rule-builders:** Add `no-transform-in-record-key` ([#323](https://github.com/marcalexiei/eslint-zod/pull/323) by [@marcalexiei](https://github.com/marcalexiei))

  The shared list of mutating Zod check names is also now exposed as `ZOD_MUTATING_CHECK_NAMES`.

## 2.0.0

### 💥 Breaking changes

- **utils:** Introduce per-file rule builder exports ([#315](https://github.com/marcalexiei/eslint-zod/pull/315) by [@nimaebra](https://github.com/nimaebra))

  Eleven additional shared rule `create` factories have been extracted from the plugins into `@eslint-zod/utils`, joining the existing `buildPreferEnumOverLiteralUnionCreate`. All rule builders are now exported as individual sub-path exports — one per rule — instead of from the package root.

  **New exports** (`@eslint-zod/utils/rule-builders/<rule-name>`):
  - `@eslint-zod/utils/rule-builders/consistent-import`
  - `@eslint-zod/utils/rule-builders/consistent-import-source`
  - `@eslint-zod/utils/rule-builders/consistent-object-schema-type`
  - `@eslint-zod/utils/rule-builders/consistent-schema-output-type-style`
  - `@eslint-zod/utils/rule-builders/consistent-schema-var-name`
  - `@eslint-zod/utils/rule-builders/no-any-schema`
  - `@eslint-zod/utils/rule-builders/no-empty-custom-schema`
  - `@eslint-zod/utils/rule-builders/no-unknown-schema`
  - `@eslint-zod/utils/rule-builders/prefer-enum-over-literal-union`
  - `@eslint-zod/utils/rule-builders/require-brand-type-parameter`
  - `@eslint-zod/utils/rule-builders/require-error-message`
  - `@eslint-zod/utils/rule-builders/schema-error-property-style`

  **Breaking changes** (removed from `@eslint-zod/utils` root):
  - `buildPreferEnumOverLiteralUnionCreate` → now exported from `@eslint-zod/utils/rule-builders/prefer-enum-over-literal-union`
  - `IMPORT_SYNTAXES` and `ImportSyntax` → now exported from `@eslint-zod/utils/rule-builders/consistent-import`
  - `isGroupFirstImportKindValidForSyntax`, `shouldIdentifierBeRenamed`, `getNamespaceAliasNameFrom`, `ImportGroupData` → removed from public API (internal to the rule builder)

## 1.3.0

### ✨ Features

- Add `buildPreferEnumOverLiteralUnionCreate` shared rule factory ([#314](https://github.com/marcalexiei/eslint-zod/pull/314) by [@marcalexiei](https://github.com/marcalexiei))

## 1.2.0

### ✨ Features

- Adds `zodCoreImportScope` ([#293](https://github.com/marcalexiei/eslint-zod/pull/293) by [@marcalexiei](https://github.com/marcalexiei))

## 1.1.0

### ✨ Features

- Remove `detectZodSchemaRootNode` from export ([#297](https://github.com/marcalexiei/eslint-zod/pull/297) by [@marcalexiei](https://github.com/marcalexiei))

  This is technically a breaking change, but since this package is only used by the plugin within this repository, I'm releasing it as a minor version.

  If you were relying on the previous behavior, feel free to open an issue and I’ll cut a follow-up release to restore compatibility.

- `detectZodSchemaRootNode#schemaType` should be the zod public name not the local one ([#297](https://github.com/marcalexiei/eslint-zod/pull/297) by [@marcalexiei](https://github.com/marcalexiei))

- **ZodImportScope:** Simplify types using sources directly ([#295](https://github.com/marcalexiei/eslint-zod/pull/295) by [@marcalexiei](https://github.com/marcalexiei))

## 1.0.1

### 🐛 Fixes

- `dist` folder is missing in published package ([#286](https://github.com/marcalexiei/eslint-zod/pull/286) by [@marcalexiei](https://github.com/marcalexiei))

## 1.0.0

### 💥 Breaking changes

- Initial release ([#277](https://github.com/marcalexiei/eslint-zod/pull/277) by [@marcalexiei](https://github.com/marcalexiei))
