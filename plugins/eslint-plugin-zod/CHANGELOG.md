# eslint-plugin-zod

## 5.7.0

### ✨ Features

- Report `.optional()` with `.default()` on an imported schema in `no-optional-and-default-together` ([#683](https://github.com/marcalexiei/eslint-zod/pull/683) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- Recognize coerced schemas in check, readonly, and exact length rules ([#714](https://github.com/marcalexiei/eslint-zod/pull/714) by [@akzarma](https://github.com/akzarma))

- Accept schema methods called on an import in `no-dynamic-schema-value` ([#683](https://github.com/marcalexiei/eslint-zod/pull/683) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.1.0)

## 5.6.4

### 🐛 Fixes

- Type the `rules` of the configs so that an Oxlint config accepts them without a spread ([#681](https://github.com/marcalexiei/eslint-zod/pull/681) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.4`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.4)

## 5.6.3

### 🐛 Fixes

- Skip the `prefer-tuple-over-array-length` autofix for more elements that accept `undefined` ([#679](https://github.com/marcalexiei/eslint-zod/pull/679) by [@marcalexiei](https://github.com/marcalexiei))

  These include conditionals, object members, codecs and literals.

- Recognize the `z.iban()` string format ([#676](https://github.com/marcalexiei/eslint-zod/pull/676) by [@marcalexiei](https://github.com/marcalexiei))

- Skip the `prefer-tuple-over-array-length` autofix when the element accepts `undefined` ([#678](https://github.com/marcalexiei/eslint-zod/pull/678) by [@leoschifrin](https://github.com/leoschifrin))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.3`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.3)

## 5.6.2

### 🐛 Fixes

- Skip the `prefer-tuple-over-array-length` autofix when copies of the element may not build the same schema, such as one registering a metadata `id`. ([#668](https://github.com/marcalexiei/eslint-zod/pull/668) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.2`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.2)

## 5.6.1

### 🐛 Fixes

- Keep the `prefer-strict-object` and `prefer-loose-object` autofix valid when `satisfies` or `as` follows the modifier. ([#663](https://github.com/marcalexiei/eslint-zod/pull/663) by [@sikhunit10](https://github.com/sikhunit10))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.1)

## 5.6.0

### ✨ Features

- Add the `importSources` setting, so rules also read Zod imported through a module that re-exports it. ([#658](https://github.com/marcalexiei/eslint-zod/pull/658) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **prefer-meta-last:** Move `.meta()` past a `.describe()` it does not override, and withhold the fix on an `id`, keys that cannot be read, or `.openapi()`. ([#658](https://github.com/marcalexiei/eslint-zod/pull/658) by [@marcalexiei](https://github.com/marcalexiei))

- Recognize `.openapi()` from `@hono/zod-openapi` and `zod-to-openapi` as a metadata method. ([#658](https://github.com/marcalexiei/eslint-zod/pull/658) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.0)

## 5.5.0

### ✨ Features

- Check a chain continuing from a local schema variable in more `problem` rules, such as `no-conflicting-checks` and `no-duplicate-schema-methods`. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))
  This analysis is complex, so please [report any wrong result](https://github.com/marcalexiei/eslint-zod/issues/new?template=bug.yml).

- Add the `union-intersection-style` rule, which enforces either `z.union()` / `z.intersection()` or `.or()` / `.and()`. ([#655](https://github.com/marcalexiei/eslint-zod/pull/655) by [@abrahamguo](https://github.com/abrahamguo))

### 🐛 Fixes

- **no-duplicate-schema-methods:** Stop reporting `.partial()` and `.required()` repeated after keys were added. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

- Stop treating a call through a variable key (`z[name]()`, `z.string()[name]()`) as a zod schema, instead of reading the variable as a method name. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta-last:** Withhold the fix when moving `.meta()` past `.describe()` or `.register()` would change which metadata wins. ([#643](https://github.com/marcalexiei/eslint-zod/pull/643) by [@marcalexiei](https://github.com/marcalexiei))

- Stop reporting methods called on a parse result, and follow a schema variable that shares its name with its type. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta-last:** Stop reporting calls chained after a parse on a schema property (`z.object({…}).shape.a.parse(x).meta({}).trim()`). ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Stop reporting string methods repeated on a property of a parsed value. ([#643](https://github.com/marcalexiei/eslint-zod/pull/643) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Compare an argument behind a non-null assertion (`keys!`) like one behind `as` or `satisfies`. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- **no-optional-and-default-together:** Stop pairing `.optional()` and `.default()` across `.nonoptional()`, and stop removing an `.optional()` that follows `.default()` with another method in between. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

- Read a key or member written as a template literal without expressions (``[`message`]``) like its string spelling. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop reporting a string's minimum and maximum length across a mutating check, which zod now accepts. ([#635](https://github.com/marcalexiei/eslint-zod/pull/635) by [@marcalexiei](https://github.com/marcalexiei))

### ♻️ Refactors

- Build the plugin object and its configs through `@eslint-zod/utils`. ([#653](https://github.com/marcalexiei/eslint-zod/pull/653) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@8.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%408.0.0)

## 5.4.0

### ✨ Features

- Add `no-duplicate-union-members` rule, reporting a member repeated in `z.union()`, `z.discriminatedUnion()`, `z.enum()` or `z.literal([...])`. ([#617](https://github.com/marcalexiei/eslint-zod/pull/617) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **no-unnecessary-readonly:** Offer a suggestion instead of an autofix, since removing `readonly` drops `readOnly` from generated JSON Schema. ([#628](https://github.com/marcalexiei/eslint-zod/pull/628) by [@marcalexiei](https://github.com/marcalexiei))

- Stop carrying checks past a method that returns another schema. ([#626](https://github.com/marcalexiei/eslint-zod/pull/626) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Stop reporting repeats that still affect the result, such as a validator after a rewrite or a second `brand()`. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

- Stop reporting a repeat when a value rewrite or a variable passed to `meta()` may have undone the earlier call. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

- **no-unnecessary-readonly:** Keep `readonly` on a date schema and around `default` or `catch`, where it still freezes the value. ([#628](https://github.com/marcalexiei/eslint-zod/pull/628) by [@marcalexiei](https://github.com/marcalexiei))

- Withhold autofixes when later code depends on the replaced schema or the fix would restore dropped metadata. ([#627](https://github.com/marcalexiei/eslint-zod/pull/627) by [@marcalexiei](https://github.com/marcalexiei))

- **no-duplicate-schema-methods:** Report wrappers repeated across their opposite, and skip repeats a later `.unwrap()` needs. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-trim-before-string-length-checks:** Ignore `.trim()` on a parsed value and withhold the fix past a method that reads the value. ([#630](https://github.com/marcalexiei/eslint-zod/pull/630) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Compare the checks before a type-changing method, reporting that they conflict rather than that the schema can never match. ([#626](https://github.com/marcalexiei/eslint-zod/pull/626) by [@marcalexiei](https://github.com/marcalexiei))

- Stop treating methods called on a parsed value as schema checks in `no-duplicate-schema-methods` and `no-conflicting-checks`. ([#629](https://github.com/marcalexiei/eslint-zod/pull/629) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@7.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%407.1.0)

## 5.3.0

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

### 📦 Dependencies

- [`@eslint-zod/utils@7.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%407.0.0)

## 5.2.2

### 🐛 Fixes

- **no-dynamic-schema-value:** Accept a schema built from a local `const` and a member access on a static value, and report parse results. ([#584](https://github.com/marcalexiei/eslint-zod/pull/584) by [@marcalexiei](https://github.com/marcalexiei))

- Report `isOptional`, `isNullable`, `isInt` and `isFinite` on a schema bound to a `const`. ([#585](https://github.com/marcalexiei/eslint-zod/pull/585) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.4.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.4.0)

## 5.2.1

### 🐛 Fixes

- Drop unreachable type-changing method entries; no rule's behavior changes ([#571](https://github.com/marcalexiei/eslint-zod/pull/571) by [@abrahamguo](https://github.com/abrahamguo))

### ♻️ Refactors

- Check zod name tables against zod's own declarations; no rule's behavior changes ([#570](https://github.com/marcalexiei/eslint-zod/pull/570) by [@abrahamguo](https://github.com/abrahamguo))

### 📦 Dependencies

- [`@eslint-zod/utils@6.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.3.0)

## 5.2.0

### ✨ Features

- **consistent-import:** Add the `default` syntax (`import z from 'zod'`) ([#566](https://github.com/marcalexiei/eslint-zod/pull/566) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **consistent-import:** The autofix no longer breaks code nor drops comments, and imports inside `declare module` blocks are checked on their own ([#566](https://github.com/marcalexiei/eslint-zod/pull/566) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.2.0)

## 5.1.0

**`eslint` is no longer needed to use this plugin.**
It loads without `eslint` ([#539](https://github.com/marcalexiei/eslint-zod/pull/539)), and it no longer depends on `@typescript-eslint/utils` ([#560](https://github.com/marcalexiei/eslint-zod/pull/560)), whose required `eslint` and `typescript` peers were installed along with it.
With oxlint, nothing from ESLint has to be installed.

### ✨ Features

- Drop `consistent-object-schema-type` from the `stylistic` config ([#537](https://github.com/marcalexiei/eslint-zod/pull/537) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- Lint `.mts` and `.cts` files, and register the exported plugin in each config so it can be re-registered. ([#500](https://github.com/marcalexiei/eslint-zod/pull/500) by [@andersk](https://github.com/andersk))

- **prefer-meta-last:** Keep `.meta()` before a parse call and in its original order ([#519](https://github.com/marcalexiei/eslint-zod/pull/519) by [@marcalexiei](https://github.com/marcalexiei))

- Stop crashing on a factory call that shares a method's name ([#505](https://github.com/marcalexiei/eslint-zod/pull/505) by [@marcalexiei](https://github.com/marcalexiei))

- **no-optional-and-default-together:** Only pair the two on the same schema ([#521](https://github.com/marcalexiei/eslint-zod/pull/521) by [@marcalexiei](https://github.com/marcalexiei))

- Withhold more fixes that would drop a comment ([#548](https://github.com/marcalexiei/eslint-zod/pull/548) by [@marcalexiei](https://github.com/marcalexiei))

- **array-style:** Stop reading an argument-less `z.array()` as the method form ([#543](https://github.com/marcalexiei/eslint-zod/pull/543) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop comparing checks across a mutating check ([#529](https://github.com/marcalexiei/eslint-zod/pull/529) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop crashing on a zero bigint divisor ([#512](https://github.com/marcalexiei/eslint-zod/pull/512) by [@marcalexiei](https://github.com/marcalexiei))

- **require-error-message:** Handle shorthand, quoted and computed keys ([#522](https://github.com/marcalexiei/eslint-zod/pull/522) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-import:** Avoid false positive and invalid fix on every `import` in a plain JavaScript file ([#503](https://github.com/marcalexiei/eslint-zod/pull/503) by [@andersk](https://github.com/andersk))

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

- Stop the top-level factory fix dropping arguments or reordering ([#516](https://github.com/marcalexiei/eslint-zod/pull/516) by [@marcalexiei](https://github.com/marcalexiei))

- Apply the shared configs to `.mts` and `.cts` files ([#536](https://github.com/marcalexiei/eslint-zod/pull/536) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Stop comparing across a callback check or past a mutated literal ([#553](https://github.com/marcalexiei/eslint-zod/pull/553) by [@marcalexiei](https://github.com/marcalexiei))

- **schema-error-property-style:** Check the `refine()` / `custom()` call itself ([#528](https://github.com/marcalexiei/eslint-zod/pull/528) by [@marcalexiei](https://github.com/marcalexiei))

- Stop fixes unbalancing a parenthesized receiver ([#513](https://github.com/marcalexiei/eslint-zod/pull/513) by [@marcalexiei](https://github.com/marcalexiei))

- **no-throw-in-refine:** Check every `.refine()` and more statement kinds ([#532](https://github.com/marcalexiei/eslint-zod/pull/532) by [@marcalexiei](https://github.com/marcalexiei))

- **no-conflicting-checks:** Analyse negative bounds and `z.iso.*()` factories ([#533](https://github.com/marcalexiei/eslint-zod/pull/533) by [@marcalexiei](https://github.com/marcalexiei))

- Stop collapsing bounds across a type-changing method or an opaque check ([#517](https://github.com/marcalexiei/eslint-zod/pull/517) by [@marcalexiei](https://github.com/marcalexiei))

- Withhold the top-level factory fix for a second deprecated format or after a `.check()` ([#551](https://github.com/marcalexiei/eslint-zod/pull/551) by [@marcalexiei](https://github.com/marcalexiei))

- The trim rules leave `z.partialRecord()` and `z.looseRecord()` keys alone ([#523](https://github.com/marcalexiei/eslint-zod/pull/523) by [@marcalexiei](https://github.com/marcalexiei))

- **no-any-schema:** Only suggest renaming the `any` factory itself ([#542](https://github.com/marcalexiei/eslint-zod/pull/542) by [@marcalexiei](https://github.com/marcalexiei))

- **require-brand-type-parameter:** Accept a brand named by a value argument ([#525](https://github.com/marcalexiei/eslint-zod/pull/525) by [@marcalexiei](https://github.com/marcalexiei))

- Cover record variants, transform factory keys and `.nonempty()` ([#535](https://github.com/marcalexiei/eslint-zod/pull/535) by [@marcalexiei](https://github.com/marcalexiei))

- **no-optional-and-default-together:** Stop emitting a broken fix for the wrapper form ([#505](https://github.com/marcalexiei/eslint-zod/pull/505) by [@marcalexiei](https://github.com/marcalexiei))

- The trim rules leave the key of a record built from named imports alone ([#554](https://github.com/marcalexiei/eslint-zod/pull/554) by [@marcalexiei](https://github.com/marcalexiei))

- Stop judging a chain resumed after a property access by the factory before it ([#547](https://github.com/marcalexiei/eslint-zod/pull/547) by [@marcalexiei](https://github.com/marcalexiei))

- **no-transform-in-record-key:** Read the key of the `record()` call itself ([#527](https://github.com/marcalexiei/eslint-zod/pull/527) by [@marcalexiei](https://github.com/marcalexiei))

- **array-style:** Keep an aliased namespace in the fix ([#511](https://github.com/marcalexiei/eslint-zod/pull/511) by [@marcalexiei](https://github.com/marcalexiei))

- Stop hoisting an object modifier over a method that overrides it ([#520](https://github.com/marcalexiei/eslint-zod/pull/520) by [@marcalexiei](https://github.com/marcalexiei))

- Keep `tsc -b` output out of the published packages ([#538](https://github.com/marcalexiei/eslint-zod/pull/538) by [@marcalexiei](https://github.com/marcalexiei))

### ♻️ Refactors

- Drop the `@typescript-eslint/utils` dependency, and with it its required `eslint` and `typescript` peers ([#560](https://github.com/marcalexiei/eslint-zod/pull/560) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.1.0)

## 5.0.1

### 🐛 Fixes

- **consistent-schema-var-name:** Keep the suggested name camelCase when `before` ends in a letter, so `user` becomes `zUser` rather than `zuser`. ([#493](https://github.com/marcalexiei/eslint-zod/pull/493) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-schema-var-name:** Ignore a parse result whose chain continues after a property access, such as `.parse(input).tags.map(fn)`. ([#492](https://github.com/marcalexiei/eslint-zod/pull/492) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.0.1)

## 5.0.0

### 💥 Breaking changes

- Remove the deprecated `no-string-schema-with-uuid` rule; use `prefer-top-level-string-formats` instead. ([#473](https://github.com/marcalexiei/eslint-zod/pull/473) by [@marcalexiei](https://github.com/marcalexiei))

- Split configs into `recommended`, `strict`, `stylistic` and `all`. ([#474](https://github.com/marcalexiei/eslint-zod/pull/474) by [@marcalexiei](https://github.com/marcalexiei))

  #### Migration guide

  `recommended` now holds only rules that catch bugs or deprecated APIs.
  Nine rules left it:

  - to `stylistic`: `array-style`, `prefer-enum-over-literal-union`, `prefer-loose-object`, `prefer-meta`, `prefer-meta-last`, `prefer-nullish`, `prefer-strict-object`, `prefer-string-schema-with-trim`
  - to `strict`: `prefer-trim-before-string-length-checks`

  Two rules joined it: `no-conflicting-checks` and `no-transform-in-record-key`.

  To keep every rule you had, add `stylistic` and switch to `strict`:

  ```diff
   export default defineConfig(
  -  eslintPluginZod.configs.recommended,
  +  eslintPluginZod.configs.strict,
  +  eslintPluginZod.configs.stylistic,
   );
  ```

  Both configs also enable rules that were in no config before.
  To avoid them, stay on `recommended` and re-enable the rules you want one by one:

  ```js
  {
    rules: {
      'zod/array-style': 'error',
      'zod/prefer-trim-before-string-length-checks': 'error',
    },
  }
  ```

  In Oxlint, spread each config's `rules` the same way.

- Publish ESM only and require Node `^20.19 || ^22.12 || >=24`; CommonJS configs still load the package through `require()`, under `.default`. ([#475](https://github.com/marcalexiei/eslint-zod/pull/475) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.0.0)

## 4.14.2

### 🐛 Fixes

- **no-duplicate-schema-methods:** A type-changing method starts a new chain segment, so `z.string().min(1).array().min(1)` is no longer reported ([#471](https://github.com/marcalexiei/eslint-zod/pull/471) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@5.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.3.0)

## 4.14.1

### 🐛 Fixes

- Stop `consistent-schema-var-name` and `no-dynamic-schema-value` reporting top-level helpers such as `z.toJSONSchema()` and `z.prettifyError()` ([#467](https://github.com/marcalexiei/eslint-zod/pull/467) by [@marcalexiei](https://github.com/marcalexiei))

- **no-function-scoped-schema:** Stop reporting top-level helpers that consume a schema, such as `z.toJSONSchema()` and `z.prettifyError()` ([#466](https://github.com/marcalexiei/eslint-zod/pull/466) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@5.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.2.0)

## 4.14.0

### ✨ Features

- **no-conflicting-checks:** Report content and pattern checks another one already implies ([#463](https://github.com/marcalexiei/eslint-zod/pull/463) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **no-duplicate-schema-methods:** Exclude `regex`, `includes`, `startsWith`, `endsWith`, and `overwrite` from duplicate-call detection ([#450](https://github.com/marcalexiei/eslint-zod/pull/450) by [@noahbald](https://github.com/noahbald))

### 📦 Dependencies

- [`@eslint-zod/utils@5.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.1.0)

## 4.13.1

### 📦 Dependencies

- [`@eslint-zod/utils@5.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.0.1)

## 4.13.0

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

## 4.12.1

### 🐛 Fixes

- **array-style:** Only rewrite `z.array()` calls the fix can preserve ([#427](https://github.com/marcalexiei/eslint-zod/pull/427) by [@ShMcK](https://github.com/ShMcK))

  The `style: "method"` fix now skips calls with extra arguments, type arguments, optional chaining, an element needing parentheses, or a comment it would drop.
  A `z` that is shadowed or imported as a type is ignored.

### ♻️ Refactors

- `buildNoTransformInRecordKeyCreate` now takes the transform names instead of a `findTransformNode` strategy, and the report points at the offending method or check rather than the whole key schema. ([#421](https://github.com/marcalexiei/eslint-zod/pull/421) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@4.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%404.0.0)

## 4.12.0

### ✨ Features

- Recognize `z.creditCard()`, the string format added in zod 4.5 ([#417](https://github.com/marcalexiei/eslint-zod/pull/417) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **consistent-schema-var-name:** Stop reporting `z.validate()` and `z.validateAsync()` results, which are booleans rather than schemas ([#417](https://github.com/marcalexiei/eslint-zod/pull/417) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@3.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.3.0)

## 4.11.0

### ✨ Features

- Add `prefer-map-set-size-over-min-max` rule, which collapses `.min(n).max(n)` with the same value on a set or map schema into `.size(n)` ([#410](https://github.com/marcalexiei/eslint-zod/pull/410) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- Report deprecated methods reached through a computed member ([#413](https://github.com/marcalexiei/eslint-zod/pull/413) by [@marcalexiei](https://github.com/marcalexiei))

  `no-number-schema-with-int`, `no-string-schema-with-uuid` and `prefer-top-level-string-formats` now report `z['string']().uuid()` and friends, without offering a fix — matching `no-number-schema-with-safe`.

### 📦 Dependencies

- [`@eslint-zod/utils@3.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.2.0)

## 4.10.0

### ✨ Features

- Add `prefer-string-length-over-min-max` rule ([#407](https://github.com/marcalexiei/eslint-zod/pull/407) by [@marcalexiei](https://github.com/marcalexiei))

  Collapses `.min(n).max(n)` with the same value on a string schema to `.length(n)`.
  Not enabled in `recommended`.

### ♻️ Refactors

- Build `no-native-enum` and `no-promise-schema` from the shared rule builders ([#403](https://github.com/marcalexiei/eslint-zod/pull/403) by [@marcalexiei](https://github.com/marcalexiei))

  No behavior change.

### 🧹 Chores

- Migrate to `changesets` v3 ([#404](https://github.com/marcalexiei/eslint-zod/pull/404) by [@marcalexiei](https://github.com/marcalexiei))

  Changelog entries no longer carry a `Thanks @…!` attribution; the pull request and commit links are unchanged.

### 📦 Dependencies

- [`@eslint-zod/utils@3.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.1.0)

## 4.9.1

### 🐛 Fixes

- `consistent-import` alias collision between two zod sources ([#376](https://github.com/marcalexiei/eslint-zod/pull/376) by [@marcalexiei](https://github.com/marcalexiei))

  Every rewritten import group received the alias `z`, so a file importing from both `zod` and `zod/v3` was fixed into two `import * as z` declarations.
  Each group now gets a distinct alias.

- `no-number-schema-with-safe`, `-finite` and `-step` missed the deprecated method mid-chain ([#383](https://github.com/marcalexiei/eslint-zod/pull/383) by [@marcalexiei](https://github.com/marcalexiei))

  All three required the deprecated call to be the last one in the chain, so `z.number().safe().min(0)` went unreported while `z.number().safe()` was flagged.
  `-step` additionally renamed the chain's outermost property, which would have rewritten `.min()` instead of `.step()`.

- `no-conflicting-checks` now recognises every deprecated chained string format ([#379](https://github.com/marcalexiei/eslint-zod/pull/379) by [@marcalexiei](https://github.com/marcalexiei))

  `.ipv4()`, `.guid()`, `.ksuid()`, `.uuidv4()`, `.xid()` and others were missing
  from the rule's table, so conflicts involving them went unreported.

- `no-conflicting-checks` no longer flags a narrowed string format as impossible ([#400](https://github.com/marcalexiei/eslint-zod/pull/400) by [@marcalexiei](https://github.com/marcalexiei))

  `z.string().uuid().uuidv4()` and `z.string().guid().uuid()` are refinements, not
  contradictions — the GUID/UUID family nests. Two different UUID versions still
  conflict.

  Also fixes `no-number-schema-with-safe`/`-step`/`-finite` matching the factory of
  an aliased import (`import { number as safe }`), and stops `no-native-enum` and
  `prefer-string-schema-with-trim` crashing on a computed factory.

- `no-any-schema` crash on a computed factory call ([#376](https://github.com/marcalexiei/eslint-zod/pull/376) by [@marcalexiei](https://github.com/marcalexiei))

  The rule threw on `z['any']()`.
  It now reports the schema without a rename suggestion.

### 📦 Dependencies

- [`@eslint-zod/utils@3.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.0.0)

## 4.9.0

### ✨ Features

- Add `prefer-nullish` rule ([#374](https://github.com/marcalexiei/eslint-zod/pull/374) by [@marcalexiei](https://github.com/marcalexiei))

  Flags chaining `.optional()` and `.nullable()` (in either order) when the two methods are directly adjacent, and autofixes the pair to `.nullish()`. Enabled in `recommended`.

### 📦 Dependencies

- [`@eslint-zod/utils@2.5.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.5.0)

## 4.8.0

### ✨ Features

- Add `no-conflicting-checks` rule ([#373](https://github.com/marcalexiei/eslint-zod/pull/373) by [@marcalexiei](https://github.com/marcalexiei))

  Flags check combinations that can never match (`.gt(10).lt(5)`, `.uuid().email()`, `.uuid().max(1)`) or are redundant/confusing (`.gt(0).positive()`, `.lowercase().uppercase()`).

  Three option-gated categories, all on by default; no autofix.

- Add `no-unnecessary-readonly` rule ([#370](https://github.com/marcalexiei/eslint-zod/pull/370) by [@marcalexiei](https://github.com/marcalexiei))

  Flags `.readonly()` on schemas whose output is already immutable — primitives/scalars, number sub-types, top-level string formats, and doubled `readonly`.

  Autofix removes the call.

- Add `prefer-tuple-over-array-length` rule ([#364](https://github.com/marcalexiei/eslint-zod/pull/364) by [@marcalexiei](https://github.com/marcalexiei))

  Flags a length-constrained `z.array()` (`.length()`, `.min()`, `.max()`) and suggests `z.tuple()`, which preserves the element count in the inferred type.

  Autofixes `.length(n)` and equal-bound `.min(n).max(n)` to a fixed tuple, and `.min(n)` to a rest tuple; everything else is report-only.

### 📦 Dependencies

- [`@eslint-zod/utils@2.4.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.4.0)

## 4.7.1

### 🐛 Fixes

- Remove deprecated `no-string-schema-with-uuid` rule from the `recommended` config ([#357](https://github.com/marcalexiei/eslint-zod/pull/357) by [@marcalexiei](https://github.com/marcalexiei))

  The rule is deprecated and superseded by `prefer-top-level-string-formats`, which is also enabled in `recommended`.
  With both rules enabled `z.string().uuid()` produced duplicate reports.

## 4.7.0

### ✨ Features

- Add `no-coerce-boolean` rule ([#342](https://github.com/marcalexiei/eslint-zod/pull/342) by [@marcalexiei](https://github.com/marcalexiei))

  Disallow `z.coerce.boolean()`, which relies on `Boolean()` and treats any non-empty string (including `"false"`) as `true`.\
  The rule offers a suggestion to replace it with `z.stringbool()`.

### 🐛 Fixes

- **no-duplicate-schema-methods:** Allow chaining of array methods ([#345](https://github.com/marcalexiei/eslint-zod/pull/345) by [@skyswordw](https://github.com/skyswordw))

  Repeated `.array()` calls are now recognized as valid nested array schemas instead of being flagged as duplicate schema method usage.

### 📦 Dependencies

- [`@eslint-zod/utils@2.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.3.0)

## 4.6.0

### ✨ Features

- Add `no-duplicate-schema-methods` rule ([#339](https://github.com/marcalexiei/eslint-zod/pull/339) by [@marcalexiei](https://github.com/marcalexiei))

  Disallows calling the same schema method more than once in a single chain.\
  Methods that are valid to repeat are excluded from the check:
  - `and`
  - `check`
  - `or`
  - `pipe`
  - `refine`
  - `register`
  - `superRefine`
  - `transform`

### 📦 Dependencies

- [`@eslint-zod/utils@2.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.2.0)

## 4.5.4

### 🧹 Chores

- Use GitHub env for OIDC publishing ([#327](https://github.com/marcalexiei/eslint-zod/pull/327) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.2`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.2)

## 4.5.3

### 🐛 Fixes

- **consistent-schema-var-name:** Refine prefix/suffix handling ([#325](https://github.com/marcalexiei/eslint-zod/pull/325) by [@toto6038](https://github.com/toto6038))

  accept a bare token matching either affix case-insensitively when only one side is configured, and use the configured affix casing in rename suggestions

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.1)

## 4.5.2

### 🐛 Fixes

- **no-transform-in-record-key:** Add `normalize` and `overwrite` methods ([#321](https://github.com/marcalexiei/eslint-zod/pull/321) by [@nimaebra](https://github.com/nimaebra))

### ♻️ Refactors

- **no-transform-in-record-key:** Use `@eslint-zod/utils/rule-builders/no-transform-in-record-key` ([#323](https://github.com/marcalexiei/eslint-zod/pull/323) by [@marcalexiei](https://github.com/marcalexiei))

- **no-throw-in-refine:** Use `@eslint-zod/utils/rule-builders/no-throw-in-refine` ([#318](https://github.com/marcalexiei/eslint-zod/pull/318) by [@nimaebra](https://github.com/nimaebra))

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.0)

## 4.5.1

### ♻️ Refactors

- Update rule builder imports to per-file `@eslint-zod/utils/rule-builders/*` paths ([#315](https://github.com/marcalexiei/eslint-zod/pull/315) by [@nimaebra](https://github.com/nimaebra))

### 📦 Dependencies

- [`@eslint-zod/utils@2.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.0.0)

## 4.5.0

### ✨ Features

- Add `no-promise-schema` rule ([#311](https://github.com/marcalexiei/eslint-zod/pull/311) by [@nimaebra](https://github.com/nimaebra))

### ♻️ Refactors

- Extract `prefer-enum-over-literal-union` rule logic into shared `@eslint-zod/utils` factory ([#314](https://github.com/marcalexiei/eslint-zod/pull/314) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@1.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.3.0)

## 4.4.0

### ✨ Features

- Add `no-schema-with-is-nullable` rule ([#307](https://github.com/marcalexiei/eslint-zod/pull/307) by [@nimaebra](https://github.com/nimaebra))

## 4.3.0

### ✨ Features

- Add `no-schema-with-is-optional` rule ([#305](https://github.com/marcalexiei/eslint-zod/pull/305) by [@nimaebra](https://github.com/nimaebra))

- Add `prefer-strict-object` and `prefer-loose-object` rules ([#303](https://github.com/marcalexiei/eslint-zod/pull/303) by [@nimaebra](https://github.com/nimaebra))

## 4.2.2

### 📦 Dependencies

- [`@eslint-zod/utils@1.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.2.0)

## 4.2.1

### ♻️ Refactors

- Make fixer return `null` instead of having two branch for `context.report` (1 with and 1 without the fixer) ([#297](https://github.com/marcalexiei/eslint-zod/pull/297) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@1.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.1.0)

## 4.2.0

### ✨ Features

- Add `no-native-enum` rule ([#294](https://github.com/marcalexiei/eslint-zod/pull/294) by [@nimaebra](https://github.com/nimaebra))

## 4.1.0

### ✨ Features

- Add new `prefer-top-level-string-formats` rule ([#288](https://github.com/marcalexiei/eslint-zod/pull/288) by [@nimaebra](https://github.com/nimaebra))

  The new `zod/prefer-top-level-string-formats` rule consolidates deprecated `z.string().<format>()` checks into a single rule.

  ### Migration from `no-string-schema-with-uuid`

  ```diff
    // eslint.config.js
    rules: {
  -   'zod/no-string-schema-with-uuid': 'error',
  +   'zod/prefer-top-level-string-formats': 'error',
    }
  ```

  If you rely on the `recommended` config, no manual change is needed. The config has been updated automatically.

  `zod/no-string-schema-with-uuid` is now deprecated and will be removed in a future major release.

## 4.0.1

### 🐛 Fixes

- `dist` folder is missing in published package ([#286](https://github.com/marcalexiei/eslint-zod/pull/286) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@1.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.0.1)

## 4.0.0

### 💥 Breaking changes

- Remove `zod/require-schema-suffix` rule ([#279](https://github.com/marcalexiei/eslint-zod/pull/279) by [@marcalexiei](https://github.com/marcalexiei))

  Use `zod/consistent-schema-var-name` instead:

  ```diff
    // eslint.config.js
    import { defineConfig } from 'eslint/config';
    import eslintPluginZod from 'eslint-plugin-zod';

    export default defineConfig(
      {
        plugins: {
          zod: eslintPluginZod,
        },
        rules: {
  -       'zod/require-schema-suffix': 'error',
  +       'zod/consistent-schema-var-name': 'error',
        }
      }
    );
  ```

- Remove `zod/prefer-namespace-import` rule ([#279](https://github.com/marcalexiei/eslint-zod/pull/279) by [@marcalexiei](https://github.com/marcalexiei))

  Use `zod/consistent-import` instead:

  ```diff
    // eslint.config.js
    import { defineConfig } from 'eslint/config';
    import eslintPluginZod from 'eslint-plugin-zod';

    export default defineConfig(
      {
        plugins: {
          zod: eslintPluginZod,
        },
        rules: {
  -       'zod/prefer-namespace-import': 'error',
  +       'zod/consistent-import': 'error', // Uses 'namespace' syntax as default
        }
      }
    );
  ```

- Split `zod-mini` rules in a separate plugin ([#277](https://github.com/marcalexiei/eslint-zod/pull/277) by [@marcalexiei](https://github.com/marcalexiei))

  `eslint-plugin-zod` now only applies to `zod`, `zod/v4`, and `zod/v3` imports.
  Rules no longer fire on `zod/mini` or `zod/v4-mini` imports.

  If you were using `eslint-plugin-zod` to lint Zod Mini schemas, install the new dedicated plugin:

  ```shell
  npm i --save-dev eslint-plugin-zod-mini
  ```

  Then replace `configs.recommendedMini` with the new plugin's `configs.recommended`:

  ```diff
    // eslint.config.js
    import { defineConfig } from 'eslint/config';
    import eslint from '@eslint/js';
    import eslintPluginZod from 'eslint-plugin-zod';
  + import eslintPluginZodMini from 'eslint-plugin-zod-mini';

    export default defineConfig(
      eslint.configs.recommended,
      eslintPluginZod.configs.recommended,
  -   eslintPluginZod.configs.recommendedMini,
  +   eslintPluginZodMini.configs.recommended,
    );
  ```

- **consistent-import-source:** Rules now apply only to zod imports ([#282](https://github.com/marcalexiei/eslint-zod/pull/282) by [@marcalexiei](https://github.com/marcalexiei))

  The plugin now ignores `zod/mini` and `zod/v4-mini` imports

### 📦 Dependencies

- [`@eslint-zod/utils@1.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.0.0)

## 3.12.1

### 🐛 Fixes

- Rules documentation reference now point to the installed tag rather than HEAD ([`8803483`](https://github.com/marcalexiei/eslint-zod/commit/8803483726ea1c00bca0e0b725d3ea6a8d29c4e5) by [@marcalexiei](https://github.com/marcalexiei))

## 3.12.0

### ✨ Features

- **prefer-trim-before-string-length-checks:** Add new rule ([#269](https://github.com/marcalexiei/eslint-zod/pull/269) by [@marcalexiei](https://github.com/marcalexiei))

## 3.11.0

### 🐛 Fixes

- **consistent-schema-var-name:** Rename ([#261](https://github.com/marcalexiei/eslint-zod/pull/261) by [@marcalexiei](https://github.com/marcalexiei))

  `3.10.0` changelog entry has been updated accordingly.

## 3.10.0

### ✨ Features

- **consistent-schema-var-name:** Add new rule ([#259](https://github.com/marcalexiei/eslint-zod/pull/259) by [@marcalexiei](https://github.com/marcalexiei))

  The new `zod/consistent-schema-var-name` rule replaces `zod/require-schema-suffix` and supports enforcing both a prefix (`before`) and/or a suffix (`after`) on Zod schema variable names.

  The default behavior is identical to `require-schema-suffix`: it enforces an `'Schema'` suffix.

  ### Migration from `require-schema-suffix`

  ```diff
    // eslint.config.js
    rules: {
  -   'zod/require-schema-suffix': 'error',
  +   'zod/consistent-schema-var-name': 'error',
    }
  ```

  If you rely on the `recommended` or `recommendedMini` configs, no manual changes are needed — both configs have been updated automatically.

  `zod/require-schema-suffix` is now deprecated and will be removed in a future major release.

## 3.9.0

### ✨ Features

- **no-number-schema-with-step:** Add new rule ([#254](https://github.com/marcalexiei/eslint-zod/pull/254) by [@andidev](https://github.com/andidev))

- **no-number-schema-with-safe:** Add new rule ([#254](https://github.com/marcalexiei/eslint-zod/pull/254) by [@andidev](https://github.com/andidev))

- **no-number-schema-with-is-int:** Add new rule ([#254](https://github.com/marcalexiei/eslint-zod/pull/254) by [@andidev](https://github.com/andidev))

- **no-number-schema-with-is-finite:** Add new rule ([#254](https://github.com/marcalexiei/eslint-zod/pull/254) by [@andidev](https://github.com/andidev))

- **no-number-schema-with-finite:** Add new rule ([#254](https://github.com/marcalexiei/eslint-zod/pull/254) by [@andidev](https://github.com/andidev))

## 3.8.0

### ✨ Features

- **consistent-schema-output-type-style:** Add new rule ([#251](https://github.com/marcalexiei/eslint-zod/pull/251) by [@marcalexiei](https://github.com/marcalexiei))

## 3.7.0

### ✨ Features

- Add support for `oxlint` ([#236](https://github.com/marcalexiei/eslint-zod/pull/236) by [@marcalexiei](https://github.com/marcalexiei))

  Installation instructions are available in the [README](https://github.com/marcalexiei/eslint-zod/tree/oxlint?tab=readme-ov-file#oxlint)!

## 3.6.0

### ✨ Features

- **no-transform-in-record-key:** Add new rule ([#247](https://github.com/marcalexiei/eslint-zod/pull/247) by [@marcalexiei](https://github.com/marcalexiei))

## 3.5.4

### 🐛 Fixes

- **prefer-string-schema-with-trim:** Skip record key schemas to prevent data loss ([#244](https://github.com/marcalexiei/eslint-zod/pull/244) by [@marcalexiei](https://github.com/marcalexiei))

## 3.5.3

### 🐛 Fixes

- **require-error-message:** Report missing parameter error only on schema node, not entire chain ([#238](https://github.com/marcalexiei/eslint-zod/pull/238) by [@marcalexiei](https://github.com/marcalexiei))

- **require-error-message:** Check all refine/custom methods in chain ([#241](https://github.com/marcalexiei/eslint-zod/pull/241) by [@marcalexiei](https://github.com/marcalexiei))

- **no-empty-custom-schema:** Chaining method to a custom schema reports a false positive ([#238](https://github.com/marcalexiei/eslint-zod/pull/238) by [@marcalexiei](https://github.com/marcalexiei))

## 3.5.2

### 🐛 Fixes

- **array-style:** Fixer removes additional methods in the chain ([#233](https://github.com/marcalexiei/eslint-zod/pull/233) by [@marcalexiei](https://github.com/marcalexiei))

### 🧹 Chores

- Migrate build to `tsdown` ([#235](https://github.com/marcalexiei/eslint-zod/pull/235) by [@marcalexiei](https://github.com/marcalexiei))

## 3.5.1

### 🐛 Fixes

- **require-schema-suffix:** Error formatting utilities should not be reported ([#227](https://github.com/marcalexiei/eslint-zod/pull/227) by [@mikededo](https://github.com/mikededo))

## 3.5.0

### ✨ Features

- Add support for ESLint 10 ([#220](https://github.com/marcalexiei/eslint-zod/pull/220) by [@marcalexiei](https://github.com/marcalexiei))

## 3.4.0

### ✨ Features

- Add `zod/mini` partial support ([#217](https://github.com/marcalexiei/eslint-zod/pull/217) by [@marcalexiei](https://github.com/marcalexiei))

## 3.3.0

### ✨ Features

- **prefer-string-schema-with-trim:** Add new rule ([#211](https://github.com/marcalexiei/eslint-zod/pull/211) by [@marcalexiei](https://github.com/marcalexiei))

  Enforce `z.string().trim()` to prevent accidental leading/trailing whitespace.

### 🐛 Fixes

- **build-zod-chain-replacement-fix:** Retain function parameters when applying fix ([#213](https://github.com/marcalexiei/eslint-zod/pull/213) by [@marcalexiei](https://github.com/marcalexiei))

  this change is applied to the following rules:
  - `no-number-schema-with-int`
  - `no-string-schema-with-uuid`

## 3.2.0

### ✨ Features

- **no-string-schema-with-uuid:** Add new rule ([#205](https://github.com/marcalexiei/eslint-zod/pull/205) by [@pourdaavar](https://github.com/pourdaavar))

## 3.1.0

### ✨ Features

- **prefer-namespace-import:** Deprecate rule in favour of `zod/consistent-import` ([#201](https://github.com/marcalexiei/eslint-zod/pull/201) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-import:** Add new rule ([#179](https://github.com/marcalexiei/eslint-zod/pull/179) by [@marcalexiei](https://github.com/marcalexiei))

## 3.0.2

### 🐛 Fixes

- **array-style:** Use collectZodChainMethods to improve detection logic ([#195](https://github.com/marcalexiei/eslint-zod/pull/195) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta-last:** Simplify detect logic ([#197](https://github.com/marcalexiei/eslint-zod/pull/197) by [@marcalexiei](https://github.com/marcalexiei))

- **no-number-schema-with-int:** Simplify detect logic ([#197](https://github.com/marcalexiei/eslint-zod/pull/197) by [@marcalexiei](https://github.com/marcalexiei))

- **no-throw-in-refine:** Missing report when refine is not the last method ([#193](https://github.com/marcalexiei/eslint-zod/pull/193) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-enum-over-literal-union:** Optional string literal unions are not flagged ([#196](https://github.com/marcalexiei/eslint-zod/pull/196) by [@marcalexiei](https://github.com/marcalexiei))

## 3.0.1

### 🐛 Fixes

- **prefer-enum-over-literal-union:** Handle empty methods ([#190](https://github.com/marcalexiei/eslint-zod/pull/190) by [@marcalexiei](https://github.com/marcalexiei))

## 3.0.0

### 💥 Breaking changes

- `eslint-plugin-zod-x` is now `eslint-plugin-zod` ([`5f4db68`](https://github.com/marcalexiei/eslint-zod/commit/5f4db6830555b65a0e1607fa8ad65988c6bfb8ef) by [@marcalexiei](https://github.com/marcalexiei))

  ***

  The author of `eslint-plugin-zod` has kindly shared ownership of the package, allowing `eslint-plugin-zod-x` to become `eslint-plugin-zod`.

  Thanks @gajus!

  ## Migrating from `eslint-plugin-zod-x`

  You can replace `eslint-plugin-zod-x` directly with `eslint-plugin-zod`.

  ### Rule prefix changes

  If you have customized rules, remove the `-x` suffix from the rule namespace.

  ```diff
  - 'zod-x/array-style': 'error',
  + 'zod/array-style': 'error',
  ```

  ### Configuration update

  ```diff
  // eslint.config.js
  import { defineConfig } from 'eslint/config';
  import eslint from '@eslint/js';
  - import eslintPluginZodX from 'eslint-plugin-zod-x';
  + import eslintPluginZod from 'eslint-plugin-zod';

  export default defineConfig(
    eslint.configs.recommended,
  - eslintPluginZodX.configs.recommended,
  + eslintPluginZod.configs.recommended,
  );
  ```

  ## Update `eslint-plugin-zod`

  When the project was taken over, `eslint-plugin-zod-x` was already at version `2.x`.

  To avoid versioning conflicts, `eslint-plugin-zod` will not publish any `2.x` releases and will instead start at version `3.x`.

  ### Supported ESLint and Zod versions

  This release supports **ESLint 9** and **Zod 4** only.
  If your project depends on an older versions, you must upgrade before adopting this version.

  ### Configuration compatibility

  You are encouraged to use the `recommended` configuration, as shown in the README.

  If the recommended configuration does not meet your requirements, the following table shows the equivalent rules between `eslint-plugin-zod-x` and `eslint-plugin-zod`:
  - `prefer-enum` → `prefer-enum-over-literal-union`
  - `require-strict` → `consistent-object-schema-type` with `allow: ['strictObject']`
  - `no-any` → `no-any-schema`

  #### Example custom configuration

  ```ts
  // eslint.config.js
  import { defineConfig } from 'eslint/config';
  import eslint from '@eslint/js';
  import eslintPluginZod from 'eslint-plugin-zod';

  export default defineConfig(eslint.configs.recommended, {
    plugins: {
      zod: eslintPluginZod,
    },
    rules: {
      'zod/no-any-schema': 'error',
      'zod/prefer-enum-over-literal-union': 'error',
      'zod/consistent-object-schema-type': [
        'error',
        {
          allow: ['strictObject'],
        },
      ],
    },
  });
  ```

## 2.1.0

### ✨ Features

- **prefer-enum-over-literal-union:** Add new rule ([#183](https://github.com/marcalexiei/eslint-zod/pull/183) by [@marcalexiei](https://github.com/marcalexiei))

- `eslint-plugin-zod-x` deprecation notice ([#184](https://github.com/marcalexiei/eslint-zod/pull/184) by [@marcalexiei](https://github.com/marcalexiei))

  This is the last `eslint-plugin-zod-x` release.
  Soon I'll release a new major version on `eslint-plugin-zod`.
  See [Takeover eslint-plugin-zod](https://github.com/marcalexiei/issues/171) for additional information.

## 2.0.1

### 🐛 Fixes

- `detectZodSchemaRootNode` doesn't detect named `z` import ([#176](https://github.com/marcalexiei/eslint-zod/pull/176) by [@marcalexiei](https://github.com/marcalexiei))

- **schema-error-property-style:** Rule should report invalid esQuery selectors ([#177](https://github.com/marcalexiei/eslint-zod/pull/177) by [@marcalexiei](https://github.com/marcalexiei))

- **schema-error-property-style:** Correct typos in schema property descriptions ([#155](https://github.com/marcalexiei/eslint-zod/pull/155) by [@ShayanTheNerd](https://github.com/ShayanTheNerd))

### 📝 Docs

- Separate rule name into title; move description to its own paragraph ([#162](https://github.com/marcalexiei/eslint-zod/pull/162) by [@marcalexiei](https://github.com/marcalexiei))

  Change coming from `eslint-doc-generator` update to v3
  - <https://github.com/bmish/eslint-doc-generator/releases/tag/v3.0.0>
  - <https://github.com/bmish/eslint-doc-generator/pull/835>
  - <https://github.com/bmish/eslint-doc-generator/pull/839>

- **prefer-namespace-import:** Add treeshaking issue link ([#173](https://github.com/marcalexiei/eslint-zod/pull/173) by [@marcalexiei](https://github.com/marcalexiei))

## 2.0.0

### 💥 Breaking changes

- Rename `no-any` to `no-any-schema` ([#154](https://github.com/marcalexiei/eslint-zod/pull/154) by [@marcalexiei](https://github.com/marcalexiei))

  The `no-any` rule has been renamed to `no-any-schema` to align with the naming convention used by other rules such as `no-unknown-schema` and `consistent-object-schema-type`.

  If you are using the `recommend` configuration, no changes are required.

  For manual configurations, update your rule key as shown below:

  ```diff
    // eslint.config.js
    import { defineConfig } from 'eslint/config';
    import eslintPluginZodX from 'eslint-plugin-zod';

    export default defineConfig(
      {
        plugins: {
          'zod-x': eslintPluginZodX,
        },
        rules: {
  -       'zod-x/no-any': 'error',
  +       'zod-x/no-any-schema': 'error',
        }
      }
    );
  ```

- **prefer-strict-object:** Remove rule ([#153](https://github.com/marcalexiei/eslint-zod/pull/153) by [@marcalexiei](https://github.com/marcalexiei))

  Use `consistent-object-schema-type` instead:

  ```diff
    // eslint.config.js
    import { defineConfig } from 'eslint/config';
    import eslintPluginZodX from 'eslint-plugin-zod';

    export default defineConfig(
      {
        plugins: {
          'zod-x': eslintPluginZodX,
        },
        rules: {
  -       'zod-x/prefer-strict-object': 'error',
  +       'zod-x/consistent-object-schema-type': [
  +         'error',
  +         { allow: ['strictObject'] },
  +       ],
        }
      }
    );
  ```

## 1.13.2

### 🐛 Fixes

- **array-style:** Handle chain methods with `style: ‘method’` ([#149](https://github.com/marcalexiei/eslint-zod/pull/149) by [@marcalexiei](https://github.com/marcalexiei))

## 1.13.1

### 🐛 Fixes

- **no-any:** Handle chained method when creating fixer ([#144](https://github.com/marcalexiei/eslint-zod/pull/144) by [@marcalexiei](https://github.com/marcalexiei))

## 1.13.0

### ✨ Features

- **prefer-namespace-import:** Add autofix for all import references ([#139](https://github.com/marcalexiei/eslint-zod/pull/139) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-strict-object:** Deprecate rule (use `consistent-object-schema-type`) ([#137](https://github.com/marcalexiei/eslint-zod/pull/137) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **prefer-namespace-import:** Handle named imports autofix correctly ([#139](https://github.com/marcalexiei/eslint-zod/pull/139) by [@marcalexiei](https://github.com/marcalexiei))

## 1.12.0

### ✨ Features

- **no-unknown-schema:** Add new rule ([#132](https://github.com/marcalexiei/eslint-zod/pull/132) by [@marcalexiei](https://github.com/marcalexiei))

### 📝 Docs

- Ensure consistent structure across rules documentation ([#133](https://github.com/marcalexiei/eslint-zod/pull/133) by [@marcalexiei](https://github.com/marcalexiei))

## 1.11.2

### 🐛 Fixes

- **require-schema-suffix:** Remove unsafe autofix ([#125](https://github.com/marcalexiei/eslint-zod/pull/125) by [@marcalexiei](https://github.com/marcalexiei))

  If you previously relied on this feature, you can safely update your code by using your IDE’s rename functionality.

  For more details, see the [`require-schema-suffix` documentation](https://github.com/marcalexiei/eslint-zod/blob/main/docs/rules/require-schema-suffix.md).

## 1.11.1

### 🐛 Fixes

- **prefer-meta:** Do not process non-zod expressions ([#122](https://github.com/marcalexiei/eslint-zod/pull/122) by [@marcalexiei](https://github.com/marcalexiei))

## 1.11.0

### ✨ Features

- **consistent-object-schema-type:** Add new rule ([#119](https://github.com/marcalexiei/eslint-zod/pull/119) by [@marcalexiei](https://github.com/marcalexiei))

## 1.10.0

### ✨ Features

- This release adds support for Zod named exports. ([#110](https://github.com/marcalexiei/eslint-zod/pull/110) by [@marcalexiei](https://github.com/marcalexiei))
  All rules should now work with default, namespace, and named import styles,
  this required a major rewrite.

  ***

  Some rules do not yet provide automatic fixes when using named imports.
  Fixes for those cases are more complex because they often require modifying import statements.

  ***

  🤕🤕🤕
  This is not a major release since doesn't add any breaking change,
  however there might be some issues due to the major refactor.

- New find logic perf improvements ([#112](https://github.com/marcalexiei/eslint-zod/pull/112) by [@marcalexiei](https://github.com/marcalexiei))

## 1.9.0

### ✨ Features

- **consistent-import-source:** Add suggestion ([#103](https://github.com/marcalexiei/eslint-zod/pull/103) by [@marcalexiei](https://github.com/marcalexiei))

## 1.8.3

### 🐛 Fixes

- **meta:** Make zod an optional peer dependency ([#105](https://github.com/marcalexiei/eslint-zod/pull/105) by [@marcalexiei](https://github.com/marcalexiei))

## 1.8.2

### 🐛 Fixes

- **array-style:** Correct rule name ([#102](https://github.com/marcalexiei/eslint-zod/pull/102) by [@marcalexiei](https://github.com/marcalexiei))

- **schema-error-property-style:** Correct rule name from 'consistent-import-source' ([#99](https://github.com/marcalexiei/eslint-zod/pull/99) by [@V1RE](https://github.com/V1RE))

- **require-brand-type-parameter:** Correct `removeBrandFunction` message typo ([#101](https://github.com/marcalexiei/eslint-zod/pull/101) by [@marcalexiei](https://github.com/marcalexiei))

## 1.8.1

### 🐛 Fixes

- **array-style:** Disallow extra properties in rule options ([#96](https://github.com/marcalexiei/eslint-zod/pull/96) by [@andreww2012](https://github.com/andreww2012))

- **prefer-namespace-import:** Treat each source as standalone group to allow using multiple versions ([#95](https://github.com/marcalexiei/eslint-zod/pull/95) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-strict-object:** Disallow extra properties in rule options ([#96](https://github.com/marcalexiei/eslint-zod/pull/96) by [@andreww2012](https://github.com/andreww2012))

- **meta:** Remove anchor from rule url prefix ([#97](https://github.com/marcalexiei/eslint-zod/pull/97) by [@andreww2012](https://github.com/andreww2012))

## 1.8.0

### ✨ Features

- **schema-error-property-style:** Add new rule ([#90](https://github.com/marcalexiei/eslint-zod/pull/90) by [@marcalexiei](https://github.com/marcalexiei))

- Support Node 25 ([#89](https://github.com/marcalexiei/eslint-zod/pull/89) by [@marcalexiei](https://github.com/marcalexiei))

- **require-brand-type-parameter:** Add new rule ([#92](https://github.com/marcalexiei/eslint-zod/pull/92) by [@marcalexiei](https://github.com/marcalexiei))

## 1.7.1

### 🐛 Fixes

- **package.json:** Add hash to readme in `homepage` field ([#69](https://github.com/marcalexiei/eslint-zod/pull/69) by [@marcalexiei](https://github.com/marcalexiei))

- **require-schema-suffix:** False positive if last method in chain is not a parse-like method ([#75](https://github.com/marcalexiei/eslint-zod/pull/75) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta-last:** Handle meta inside objects ([#73](https://github.com/marcalexiei/eslint-zod/pull/73) by [@marcalexiei](https://github.com/marcalexiei))

## 1.7.0

### ✨ Features

- **no-number-schema-with-int:** Add new rule ([#61](https://github.com/marcalexiei/eslint-zod/pull/61) by [@marcalexiei](https://github.com/marcalexiei))

  Thanks to @ulrichstark for the proposal

### 🐛 Fixes

- Create compatible plugin/config types to avoid external types references ([#65](https://github.com/marcalexiei/eslint-zod/pull/65) by [@marcalexiei](https://github.com/marcalexiei))

### 📝 Docs

- Format rules descriptions consistently marking methods with “`” ([#67](https://github.com/marcalexiei/eslint-zod/pull/67) by [@marcalexiei](https://github.com/marcalexiei))

- **README:** Improve install and configuration ([#68](https://github.com/marcalexiei/eslint-zod/pull/68) by [@marcalexiei](https://github.com/marcalexiei))

## 1.6.0

### ✨ Features

- **no-optional-and-default-together:** Add new rule ([#53](https://github.com/marcalexiei/eslint-zod/pull/53) by [@ulrichstark](https://github.com/ulrichstark))

- **no-optional-and-default-together:** Add different message when `preferredMethod` !== `none` ([#57](https://github.com/marcalexiei/eslint-zod/pull/57) by [@marcalexiei](https://github.com/marcalexiei))

## 1.5.1

### 🐛 Fixes

- Simplify plugin type ([#45](https://github.com/marcalexiei/eslint-zod/pull/45) by [@marcalexiei](https://github.com/marcalexiei))

  Refactor plugin `rules` object to use `Record<string, TSESLint.LooseRuleDefinition>` type.
  This eliminates the need to export rule options from individual rule files, fixing the `TS4023` TypeScript error:

  ```text
  Exported variable 'eslintPluginZodX' has or is using name 'Options' from external module "./src/rules/array-style" but cannot be named.
  ```

- Plugin type is incompatible with `eslint#defineConfig` ([#50](https://github.com/marcalexiei/eslint-zod/pull/50) by [@marcalexiei](https://github.com/marcalexiei))

## 1.5.0

### ✨ Features

- **consistent-import-source:** Add support for `zod/mini` and `zod/v4-mini` ([#41](https://github.com/marcalexiei/eslint-zod/pull/41) by [@SimonVadier](https://github.com/SimonVadier))

### 🐛 Fixes

- **prefer-namespace-import:** Account for type imports ([#40](https://github.com/marcalexiei/eslint-zod/pull/40) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta-last:** Matching meta() from other packages ([#43](https://github.com/marcalexiei/eslint-zod/pull/43) by [@marcalexiei](https://github.com/marcalexiei))

### 📝 Docs

- Improve description meta ([#36](https://github.com/marcalexiei/eslint-zod/pull/36) by [@marcalexiei](https://github.com/marcalexiei))

## 1.4.0

### ✨ Features

- **require-error-message:** Add new rule ([#26](https://github.com/marcalexiei/eslint-zod/pull/26) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- **require-schema-suffix:** Some data returning methods are missing ([#28](https://github.com/marcalexiei/eslint-zod/pull/28) by [@marcalexiei](https://github.com/marcalexiei))

- **require-schema-suffix:** Ignore codec ([#29](https://github.com/marcalexiei/eslint-zod/pull/29) by [@marcalexiei](https://github.com/marcalexiei))

## 1.3.0

### ✨ Features

- **require-schema-suffix:** Add new rule ([#21](https://github.com/marcalexiei/eslint-zod/pull/21) by [@marcalexiei](https://github.com/marcalexiei))

## 1.2.0

### ✨ Features

- **consistent-import-source:** Add new rule ([#19](https://github.com/marcalexiei/eslint-zod/pull/19) by [@marcalexiei](https://github.com/marcalexiei))

## 1.1.0

### ✨ Features

- **no-empty-custom-schema:** Add new rule ([#15](https://github.com/marcalexiei/eslint-zod/pull/15) by [@marcalexiei](https://github.com/marcalexiei))

### 📝 Docs

- Uniform rules documentation ([#17](https://github.com/marcalexiei/eslint-zod/pull/17) by [@marcalexiei](https://github.com/marcalexiei))

## 1.0.2

### 🧹 Chores

- Refine `.npmrc` (userland not affected) ([`4ad66fc`](https://github.com/marcalexiei/eslint-zod/commit/4ad66fcaa29c0d214a0b204bec39a8ea21c45d2b) by [@marcalexiei](https://github.com/marcalexiei))

## 1.0.1

### 🧹 Chores

- Retry trusted publising ([`dccc798`](https://github.com/marcalexiei/eslint-zod/commit/dccc798bffad3300e1da7de4f48d73afa7696e22) by [@marcalexiei](https://github.com/marcalexiei))

## 1.0.0

### 💥 Breaking changes

- Initial release ([`97b9d55`](https://github.com/marcalexiei/eslint-zod/commit/97b9d55ad27fea0d2e4e90653bacee4f38d1ddfd) by [@marcalexiei](https://github.com/marcalexiei))

### ✨ Features

- **no-any:** Add new rule ([`f2b3200`](https://github.com/marcalexiei/eslint-zod/commit/f2b3200344bbf673fb432fa991a0d6b48263f74a) by [@marcalexiei](https://github.com/marcalexiei))

- **no-throw-in-refine:** Add new rule ([`25e049f`](https://github.com/marcalexiei/eslint-zod/commit/25e049fbcbb090c6b42e9bf43687a88ec2c05eb1) by [@marcalexiei](https://github.com/marcalexiei))

- **array-style:** Add new rule ([`44f370f`](https://github.com/marcalexiei/eslint-zod/commit/44f370f4d9c7594c33ff19d48991072c3b1ed2fb) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-namespace-import:** Add new rule ([`35ae1ad`](https://github.com/marcalexiei/eslint-zod/commit/35ae1ad6e9a8c2438afc17a6584bacd01334f5c7) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-strict-object:** Add new rule ([`bcedf76`](https://github.com/marcalexiei/eslint-zod/commit/bcedf76533b3efc2c1a20db7c50354f5f8ae262a) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta-last:** New rule ([`aa189ea`](https://github.com/marcalexiei/eslint-zod/commit/aa189ea5f6a1da8f2cb79853842a2c5db60ce961) by [@marcalexiei](https://github.com/marcalexiei))

- **prefer-meta:** Add new rule ([`672f6ee`](https://github.com/marcalexiei/eslint-zod/commit/672f6ee368ad3dd9a762b68542a43f705dadf6bc) by [@marcalexiei](https://github.com/marcalexiei))
