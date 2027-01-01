# eslint-plugin-zod-mini

## 2.5.5

### 🐛 Fixes

- Recognize coerced schemas in check, readonly, and exact length rules ([#714](https://github.com/marcalexiei/eslint-zod/pull/714) by [@akzarma](https://github.com/akzarma))

- Accept schema methods called on an import in `no-dynamic-schema-value` ([#683](https://github.com/marcalexiei/eslint-zod/pull/683) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.1.0)

## 2.5.4

### 🐛 Fixes

- Type the `rules` of the configs so that an Oxlint config accepts them without a spread ([#681](https://github.com/marcalexiei/eslint-zod/pull/681) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.4`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.4)

## 2.5.3

### 🐛 Fixes

- Skip the `prefer-tuple-over-array-length` autofix for more elements that accept `undefined` ([#679](https://github.com/marcalexiei/eslint-zod/pull/679) by [@marcalexiei](https://github.com/marcalexiei))

  These include conditionals, object members, codecs and literals.

- Recognize the `z.iban()` string format ([#676](https://github.com/marcalexiei/eslint-zod/pull/676) by [@marcalexiei](https://github.com/marcalexiei))

- Skip the `prefer-tuple-over-array-length` autofix when the element accepts `undefined` ([#678](https://github.com/marcalexiei/eslint-zod/pull/678) by [@leoschifrin](https://github.com/leoschifrin))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.3`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.3)

## 2.5.2

### 🐛 Fixes

- Skip the `prefer-tuple-over-array-length` autofix when copies of the element may not build the same schema, such as one registering a metadata `id`. ([#668](https://github.com/marcalexiei/eslint-zod/pull/668) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.2`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.2)

## 2.5.1

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.1)

## 2.5.0

### ✨ Features

- Add the `importSources` setting, so rules also read Zod imported through a module that re-exports it. ([#658](https://github.com/marcalexiei/eslint-zod/pull/658) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.0)

## 2.4.0

### ✨ Features

- Check a chain continuing from a local schema variable in more `problem` rules, such as `no-conflicting-checks` and `no-duplicate-schema-methods`. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))
  This analysis is complex, so please [report any wrong result](https://github.com/marcalexiei/eslint-zod/issues/new?template=bug.yml).

### 🐛 Fixes

- Stop treating a call through a variable key (`z[name]()`, `z.string()[name]()`) as a zod schema, instead of reading the variable as a method name. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- Stop reporting methods called on a parse result, and follow a schema variable that shares its name with its type. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Stop reporting string methods repeated on a property of a parsed value. ([#643](https://github.com/marcalexiei/eslint-zod/pull/643) by [@marcalexiei](https://github.com/marcalexiei))

- Read a key or member written as a template literal without expressions (``[`message`]``) like its string spelling. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop reporting a string's minimum and maximum length across a mutating check, which zod now accepts. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

### ♻️ Refactors

- Build the plugin object and its configs through `@eslint-zod/utils`. ([#653](https://github.com/marcalexiei/eslint-zod/pull/653) by [@marcalexiei](https://github.com/marcalexiei))

### 🧹 Chores

- Drop the unused `@typescript-eslint/types` dependency ([#651](https://github.com/marcalexiei/eslint-zod/pull/651) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@8.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%408.0.0)

## 2.3.0

### ✨ Features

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

- **no-conflicting-checks:** Compare the checks before a type-changing method, reporting that they conflict rather than that the schema can never match. ([#626](https://github.com/marcalexiei/eslint-zod/pull/626) by [@marcalexiei](https://github.com/marcalexiei))

- Stop treating methods called on a parsed value as schema checks in `no-duplicate-schema-methods` and `no-conflicting-checks`. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@7.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%407.1.0)

## 2.2.0

### ✨ Features

- Follow `let` and `var` bindings that are never reassigned, as `const` bindings already are ([#601](https://github.com/marcalexiei/eslint-zod/pull/601) by [@marcalexiei](https://github.com/marcalexiei))

  Rules that read a schema or value through a variable now report the same code whichever keyword declares it.

- Add `consistent-object-property-key-style` rule ([#612](https://github.com/marcalexiei/eslint-zod/pull/612) by [@xct007](https://github.com/xct007))

  Off by default: the rule is in `all` only.

- Add `no-reshape-on-refined-object` rule ([#600](https://github.com/marcalexiei/eslint-zod/pull/600) by [@marcalexiei](https://github.com/marcalexiei))

  It reports reshaping calls that zod throws on once an object schema has a refinement.

### 🐛 Fixes

- Follow a schema variable whose initializer carries `as`, `satisfies` or `!` in `prefer-validate` ([#614](https://github.com/marcalexiei/eslint-zod/pull/614) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@7.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%407.0.0)

## 2.1.3

### 🐛 Fixes

- **no-dynamic-schema-value:** Accept a schema built from a local `const` and a member access on a static value, and report parse results. ([#584](https://github.com/marcalexiei/eslint-zod/pull/584) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.4.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.4.0)

## 2.1.2

### 📦 Dependencies

- [`@eslint-zod/utils@6.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.3.0)

## 2.1.1

### 🐛 Fixes

- **consistent-import:** The autofix no longer breaks code nor drops comments, and imports inside `declare module` blocks are checked on their own ([#566](https://github.com/marcalexiei/eslint-zod/pull/566) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.2.0)

## 2.1.0

**`eslint` is no longer needed to use this plugin.**
It loads without `eslint` ([#539](https://github.com/marcalexiei/eslint-zod/pull/539)), and it no longer depends on `@typescript-eslint/utils` ([#560](https://github.com/marcalexiei/eslint-zod/pull/560)), whose required `eslint` and `typescript` peers were installed along with it.
With oxlint, nothing from ESLint has to be installed.

### 🐛 Fixes

- Lint `.mts` and `.cts` files, and register the exported plugin in each config so it can be re-registered. ([#500](https://github.com/marcalexiei/eslint-zod/pull/500) by [@andersk](https://github.com/andersk))

- Stop crashing on a factory call that shares a method's name ([#505](https://github.com/marcalexiei/eslint-zod/pull/505) by [@marcalexiei](https://github.com/marcalexiei))

- Withhold more fixes that would drop a comment ([#548](https://github.com/marcalexiei/eslint-zod/pull/548) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop comparing checks across a mutating check ([#529](https://github.com/marcalexiei/eslint-zod/pull/529) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop crashing on a zero bigint divisor ([#512](https://github.com/marcalexiei/eslint-zod/pull/512) by [@marcalexiei](https://github.com/marcalexiei))

- **require-error-message:** Handle shorthand, quoted and computed keys ([#522](https://github.com/marcalexiei/eslint-zod/pull/522) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Allow methods that are meant to repeat ([#526](https://github.com/marcalexiei/eslint-zod/pull/526) by [@marcalexiei](https://github.com/marcalexiei))

- Load without `eslint` installed ([#539](https://github.com/marcalexiei/eslint-zod/pull/539) by [@marcalexiei](https://github.com/marcalexiei))

- Withhold fixes that would drop a comment ([#524](https://github.com/marcalexiei/eslint-zod/pull/524) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-enum-over-literal-union:** Only accept bare `z.literal()` members ([#514](https://github.com/marcalexiei/eslint-zod/pull/514) by [@marcalexiei](https://github.com/marcalexiei))

- Stop two fixes moving a length check ahead of a check that rewrites the value ([#552](https://github.com/marcalexiei/eslint-zod/pull/552) by [@marcalexiei](https://github.com/marcalexiei))

- **no-dynamic-schema-value:** Ignore the input of a chained parse call ([#530](https://github.com/marcalexiei/eslint-zod/pull/530) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-object-schema-type:** Rename the factory in the suggestion ([#541](https://github.com/marcalexiei/eslint-zod/pull/541) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta:** Leave a spread argument unfixed ([#540](https://github.com/marcalexiei/eslint-zod/pull/540) by [@marcalexiei](https://github.com/marcalexiei))

- Treat `toJSONSchema()`, `isOptional()`, `isNullable()` and `apply()` as ending a schema chain ([#550](https://github.com/marcalexiei/eslint-zod/pull/550) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-tuple-over-array-length:** Guard the fix against unsafe rewrites ([#518](https://github.com/marcalexiei/eslint-zod/pull/518) by [@marcalexiei](https://github.com/marcalexiei))

- Apply the shared configs to `.mts` and `.cts` files ([#536](https://github.com/marcalexiei/eslint-zod/pull/536) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop comparing across a callback check or past a mutated literal ([#553](https://github.com/marcalexiei/eslint-zod/pull/553) by [@marcalexiei](https://github.com/marcalexiei))

- **schema-error-property-style:** Check the `refine()` / `custom()` call itself ([#528](https://github.com/marcalexiei/eslint-zod/pull/528) by [@marcalexiei](https://github.com/marcalexiei))

- Stop fixes unbalancing a parenthesized receiver ([#513](https://github.com/marcalexiei/eslint-zod/pull/513) by [@marcalexiei](https://github.com/marcalexiei))

- **no-throw-in-refine:** Check every `.refine()` and more statement kinds ([#532](https://github.com/marcalexiei/eslint-zod/pull/532) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Analyse negative bounds and `z.iso.*()` factories ([#533](https://github.com/marcalexiei/eslint-zod/pull/533) by [@marcalexiei](https://github.com/marcalexiei))

- Stop collapsing bounds across a type-changing method or an opaque check ([#517](https://github.com/marcalexiei/eslint-zod/pull/517) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Drop `.or()` and `.and()`, which `zod/mini` does not have ([#555](https://github.com/marcalexiei/eslint-zod/pull/555) by [@marcalexiei](https://github.com/marcalexiei))

- **no-any-schema:** Only suggest renaming the `any` factory itself ([#542](https://github.com/marcalexiei/eslint-zod/pull/542) by [@marcalexiei](https://github.com/marcalexiei))

- **require-brand-type-parameter:** Accept a brand named by a value argument ([#525](https://github.com/marcalexiei/eslint-zod/pull/525) by [@marcalexiei](https://github.com/marcalexiei))

- Cover record variants, transform factory keys and `.nonempty()` ([#535](https://github.com/marcalexiei/eslint-zod/pull/535) by [@marcalexiei](https://github.com/marcalexiei))

- Stop judging a chain resumed after a property access by the factory before it ([#547](https://github.com/marcalexiei/eslint-zod/pull/547) by [@marcalexiei](https://github.com/marcalexiei))

- **no-transform-in-record-key:** Read the key of the `record()` call itself ([#527](https://github.com/marcalexiei/eslint-zod/pull/527) by [@marcalexiei](https://github.com/marcalexiei))

- Keep `tsc -b` output out of the published packages ([#538](https://github.com/marcalexiei/eslint-zod/pull/538) by [@marcalexiei](https://github.com/marcalexiei))

### ♻️ Refactors

- Drop the `@typescript-eslint/utils` dependency, and with it its required `eslint` and `typescript` peers ([#560](https://github.com/marcalexiei/eslint-zod/pull/560) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.1.0)

## 2.0.1

### 🐛 Fixes

- **consistent-schema-var-name:** Keep the suggested name camelCase when `before` ends in a letter, so `user` becomes `zUser` rather than `zuser`. ([#493](https://github.com/marcalexiei/eslint-zod/pull/493) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-schema-var-name:** Ignore a parse result whose chain continues after a property access, such as `.parse(input).tags.map(fn)`. ([#492](https://github.com/marcalexiei/eslint-zod/pull/492) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.0.1)

## 2.0.0

### 💥 Breaking changes

- Split configs into `recommended`, `strict`, `stylistic` and `all`. ([#474](https://github.com/marcalexiei/eslint-zod/pull/474) by [@marcalexiei](https://github.com/marcalexiei))

  #### Migration guide

  `recommended` now holds only rules that catch bugs or deprecated APIs.
  Three rules left it for `stylistic`: `prefer-enum-over-literal-union`, `prefer-meta` and `prefer-nullish`.

  Two rules joined it: `no-conflicting-checks` and `no-transform-in-record-key`.

  To keep every rule you had, add `stylistic`:

  ```diff
   export default defineConfig(
     eslintPluginZodMini.configs.recommended,
  +  eslintPluginZodMini.configs.stylistic,
   );
  ```

  `stylistic` also enables rules that were in no config before.
  To avoid them, re-enable only the three rules instead:

  ```js
  {
    rules: {
      'zod-mini/prefer-enum-over-literal-union': 'error',
      'zod-mini/prefer-meta': 'error',
      'zod-mini/prefer-nullish': 'error',
    },
  }
  ```

  In Oxlint, spread each config's `rules` the same way.

- Publish ESM only and require Node `^20.19 || ^22.12 || >=24`; CommonJS configs still load the package through `require()`, under `.default`. ([#475](https://github.com/marcalexiei/eslint-zod/pull/475) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.0.0)

## 1.11.2

### 🐛 Fixes

- **no-duplicate-schema-methods:** A type-changing method starts a new chain segment, so `z.string().min(1).array().min(1)` is no longer reported ([#471](https://github.com/marcalexiei/eslint-zod/pull/471) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@5.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.3.0)

## 1.11.1

### 🐛 Fixes

- Stop `consistent-schema-var-name` and `no-dynamic-schema-value` reporting top-level helpers such as `z.toJSONSchema()` and `z.prettifyError()` ([#467](https://github.com/marcalexiei/eslint-zod/pull/467) by [@marcalexiei](https://github.com/marcalexiei))

- **no-function-scoped-schema:** Stop reporting top-level helpers that consume a schema, such as `z.toJSONSchema()` and `z.prettifyError()` ([#466](https://github.com/marcalexiei/eslint-zod/pull/466) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@5.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.2.0)

## 1.11.0

### ✨ Features

- **no-conflicting-checks:** Report content and pattern checks another one already implies ([#463](https://github.com/marcalexiei/eslint-zod/pull/463) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@5.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.1.0)

## 1.10.1

### 📦 Dependencies

- [`@eslint-zod/utils@5.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.0.1)

## 1.10.0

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

### 📦 Dependencies

- [`@eslint-zod/utils@5.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.0.0)

## 1.9.1

### ♻️ Refactors

- `buildNoTransformInRecordKeyCreate` now takes the transform names instead of a `findTransformNode` strategy, and the report points at the offending method or check rather than the whole key schema. ([#421](https://github.com/marcalexiei/eslint-zod/pull/421) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@4.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%404.0.0)

## 1.9.0

### ✨ Features

- Recognize `z.creditCard()`, the string format added in zod 4.5 ([#417](https://github.com/marcalexiei/eslint-zod/pull/417) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **consistent-schema-var-name:** Stop reporting `z.validate()` and `z.validateAsync()` results, which are booleans rather than schemas ([#417](https://github.com/marcalexiei/eslint-zod/pull/417) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@3.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.3.0)

## 1.8.0

### ✨ Features

- Add `prefer-map-set-size-over-min-max` rule, which collapses `z.minSize(n)` and `z.maxSize(n)` with the same value into `z.size(n)` ([#410](https://github.com/marcalexiei/eslint-zod/pull/410) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@3.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.2.0)

## 1.7.0

### ✨ Features

- Add `no-native-enum` and `no-promise-schema` rules ([#403](https://github.com/marcalexiei/eslint-zod/pull/403) by [@marcalexiei](https://github.com/marcalexiei))

  Flag the deprecated `z.nativeEnum()` (autofixed to `z.enum()` for namespace calls) and `z.promise()`. Both enabled in `recommended`.

- Add `prefer-string-length-over-min-max` rule ([#407](https://github.com/marcalexiei/eslint-zod/pull/407) by [@marcalexiei](https://github.com/marcalexiei))

  Collapses `z.minLength(n)` and `z.maxLength(n)` with the same value on a string schema to `z.length(n)`.
  Not enabled in `recommended`.

### 🧹 Chores

- Migrate to `changesets` v3 ([#404](https://github.com/marcalexiei/eslint-zod/pull/404) by [@marcalexiei](https://github.com/marcalexiei))

  Changelog entries no longer carry a `Thanks @…!` attribution; the pull request and commit links are unchanged.

### 📦 Dependencies

- [`@eslint-zod/utils@3.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.1.0)

## 1.6.1

### 🐛 Fixes

- `prefer-meta` autofix corrupting a computed `z['describe'](…)` call ([#401](https://github.com/marcalexiei/eslint-zod/pull/401) by [@marcalexiei](https://github.com/marcalexiei))

  The fixer renamed the callee's property to `meta` without checking that it was an identifier, so a computed key was rewritten into the undeclared identifier `meta`: `z['describe']('x')` became `z[meta]({ description: 'x' })`.
  Such a call is now reported without a fix.

- `no-any-schema` crash on a computed factory call ([#376](https://github.com/marcalexiei/eslint-zod/pull/376) by [@marcalexiei](https://github.com/marcalexiei))

  The rule threw on `z['any']()`.
  It now reports the schema without a rename suggestion.

- `consistent-import` alias collision between two zod sources ([#376](https://github.com/marcalexiei/eslint-zod/pull/376) by [@marcalexiei](https://github.com/marcalexiei))

  Every rewritten import group received the alias `z`, so a file importing from both `zod/mini` and `zod/v4-mini` was fixed into two `import * as z` declarations.
  Each group now gets a distinct alias.

- `no-conflicting-checks` no longer flags a narrowed string format as impossible ([#400](https://github.com/marcalexiei/eslint-zod/pull/400) by [@marcalexiei](https://github.com/marcalexiei))

  `z.string().check(z.uuid(), z.uuidv4())` is a refinement, not a contradiction —
  the GUID/UUID family nests. Two different UUID versions still conflict.

  Also stops `no-coerce-boolean`, `no-throw-in-refine` and
  `prefer-enum-over-literal-union` crashing on `z.coerce['boolean']()`,
  `z.string().check(z.refine())` and `z.literal()`.

### 📦 Dependencies

- [`@eslint-zod/utils@3.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.0.0)

## 1.6.0

### ✨ Features

- Add `prefer-nullish` rule ([#374](https://github.com/marcalexiei/eslint-zod/pull/374) by [@marcalexiei](https://github.com/marcalexiei))

  Flags nesting `z.optional()` and `z.nullable()` (in either order) when the outer wrapper's single argument is directly the other bare wrapper, and autofixes it to `z.nullish()`. Enabled in `recommended`.

### 📦 Dependencies

- [`@eslint-zod/utils@2.5.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.5.0)

## 1.5.0

### ✨ Features

- Add `no-conflicting-checks` rule ([#373](https://github.com/marcalexiei/eslint-zod/pull/373) by [@marcalexiei](https://github.com/marcalexiei))

  Flags checks that can never match together (`z.check(z.gt(10), z.lt(5))`, `z.check(z.url(), z.email())`), redundant/confusing combinations, and checks that don't apply to the schema's base type (`z.number().check(z.minLength(1))` silently accepts everything).

  Three option-gated categories, all on by default; no autofix.

- Add `prefer-tuple-over-array-length` rule ([#364](https://github.com/marcalexiei/eslint-zod/pull/364) by [@marcalexiei](https://github.com/marcalexiei))

  Flags a length-constrained `z.array()` (`.check(z.length())`, `.check(z.minLength())`, `.check(z.maxLength())`) and suggests `z.tuple()`, which preserves the element count in the inferred type.

  Autofixes `z.length(n)` and equal-bound `z.minLength(n)` + `z.maxLength(n)` to a fixed tuple, and `z.minLength(n)` to a rest tuple; everything else is report-only.

- Add `no-unnecessary-readonly` rule ([#370](https://github.com/marcalexiei/eslint-zod/pull/370) by [@marcalexiei](https://github.com/marcalexiei))

  Flags `z.readonly()` on schemas whose output is already immutable — primitives/scalars, number sub-types, top-level string formats, and doubled `readonly`.

  Autofix unwraps the schema.

### 📦 Dependencies

- [`@eslint-zod/utils@2.4.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.4.0)

## 1.4.0

### ✨ Features

- Add `no-coerce-boolean` rule ([#342](https://github.com/marcalexiei/eslint-zod/pull/342) by [@marcalexiei](https://github.com/marcalexiei))

  Disallow `z.coerce.boolean()`, which relies on `Boolean()` and treats any non-empty string (including `"false"`) as `true`.\
  The rule offers a suggestion to replace it with `z.stringbool()`.

### 📦 Dependencies

- [`@eslint-zod/utils@2.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.3.0)

## 1.3.0

### ✨ Features

- Add `no-duplicate-schema-methods` rule ([#339](https://github.com/marcalexiei/eslint-zod/pull/339) by [@marcalexiei](https://github.com/marcalexiei))

  Disallows calling the same schema method more than once in a single chain.\
  Methods that are valid to repeat are excluded from the check:
  - `and`
  - `check`
  - `or`
  - `register`

### 📦 Dependencies

- [`@eslint-zod/utils@2.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.2.0)

## 1.2.2

### 🧹 Chores

- Use GitHub env for OIDC publishing ([#327](https://github.com/marcalexiei/eslint-zod/pull/327) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.2`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.2)

## 1.2.1

### 🐛 Fixes

- **consistent-schema-var-name:** Refine prefix/suffix handling ([#325](https://github.com/marcalexiei/eslint-zod/pull/325) by [@toto6038](https://github.com/toto6038))

  accept a bare token matching either affix case-insensitively when only one side is configured, and use the configured affix casing in rename suggestions

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.1)

## 1.2.0

### ✨ Features

- Add `no-transform-in-record-key` rule ([#320](https://github.com/marcalexiei/eslint-zod/pull/320) by [@nimaebra](https://github.com/nimaebra))

- **rule-builders:** Add `no-throw-in-refine` ([#318](https://github.com/marcalexiei/eslint-zod/pull/318) by [@nimaebra](https://github.com/nimaebra))

  The `no-throw-in-refine` create logic has been extracted into `@eslint-zod/utils` so both
  `eslint-plugin-zod` and `eslint-plugin-zod-mini` use the same shared implementation.

### ♻️ Refactors

- **no-transform-in-record-key:** Use `@eslint-zod/utils/rule-builders/no-transform-in-record-key` ([#323](https://github.com/marcalexiei/eslint-zod/pull/323) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.0)

## 1.1.1

### ♻️ Refactors

- Update rule builder imports to per-file `@eslint-zod/utils/rule-builders/*` paths ([#315](https://github.com/marcalexiei/eslint-zod/pull/315) by [@nimaebra](https://github.com/nimaebra))

### 📦 Dependencies

- [`@eslint-zod/utils@2.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.0.0)

## 1.1.0

### ✨ Features

- Add `prefer-enum-over-literal-union` rule ([#314](https://github.com/marcalexiei/eslint-zod/pull/314) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@1.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.3.0)

## 1.0.3

### 📝 Docs

- **README:** Correct `zod/mini` URL ([#293](https://github.com/marcalexiei/eslint-zod/pull/293) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@1.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.2.0)

## 1.0.2

### ♻️ Refactors

- **prefer-meta:** Rely on `detectZodSchemaRootNode` to detect describe methods ([#297](https://github.com/marcalexiei/eslint-zod/pull/297) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@1.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.1.0)

## 1.0.1

### 🐛 Fixes

- `dist` folder is missing in published package ([#286](https://github.com/marcalexiei/eslint-zod/pull/286) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@1.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.0.1)

## 1.0.0

### 💥 Breaking changes

- Initial release ([#277](https://github.com/marcalexiei/eslint-zod/pull/277) by [@marcalexiei](https://github.com/marcalexiei))

  This plugin visits only schemas coming from `zod/mini` and `zod/v4-mini`

  It supports the following rules from `eslint-plugin-zod`:
  - `consistent-import`
  - `consistent-import-source`
  - `consistent-object-schema-type`
  - `consistent-schema-output-type-style`
  - `consistent-schema-var-name`
  - `no-any-schema`
  - `no-empty-custom-schema`
  - `no-unknown-schema`
  - `prefer-meta`
  - `require-brand-type-parameter`
  - `require-error-message`
  - `schema-error-property-style`

  A `recommended` config is exposed by the plugin for easy setup

### 📦 Dependencies

- [`@eslint-zod/utils@1.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.0.0)
