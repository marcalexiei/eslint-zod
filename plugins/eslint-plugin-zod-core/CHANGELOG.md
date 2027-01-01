# eslint-plugin-zod-core

## 2.3.5

### 📦 Dependencies

- [`@eslint-zod/utils@9.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.1.0)

## 2.3.4

### 🐛 Fixes

- Type the `rules` of the configs so that an Oxlint config accepts them without a spread ([#681](https://github.com/marcalexiei/eslint-zod/pull/681) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.4`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.4)

## 2.3.3

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.3`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.3)

## 2.3.2

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.2`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.2)

## 2.3.1

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.1)

## 2.3.0

### ✨ Features

- Add the `importSources` setting, so rules also read Zod imported through a module that re-exports it. ([#658](https://github.com/marcalexiei/eslint-zod/pull/658) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@9.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%409.0.0)

## 2.2.1

### 🐛 Fixes

- Stop treating a call through a variable key (`z[name]()`, `z.string()[name]()`) as a zod schema, instead of reading the variable as a method name. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

- Read a key or member written as a template literal without expressions (``[`message`]``) like its string spelling. ([#648](https://github.com/marcalexiei/eslint-zod/pull/648) by [@marcalexiei](https://github.com/marcalexiei))

### ♻️ Refactors

- Build the plugin object and its configs through `@eslint-zod/utils`. ([#653](https://github.com/marcalexiei/eslint-zod/pull/653) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@8.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%408.0.0)

## 2.2.0

### ✨ Features

- Add `no-duplicate-union-members` to `eslint-plugin-zod-core`, reporting a member repeated in `_union()`, `_discriminatedUnion()`, `_enum()` or `_literal([...])`. ([#618](https://github.com/marcalexiei/eslint-zod/pull/618) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@7.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%407.1.0)

## 2.1.4

### 📦 Dependencies

- [`@eslint-zod/utils@7.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%407.0.0)

## 2.1.3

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

- Load without `eslint` installed ([#539](https://github.com/marcalexiei/eslint-zod/pull/539) by [@marcalexiei](https://github.com/marcalexiei))

- Apply the shared configs to `.mts` and `.cts` files ([#536](https://github.com/marcalexiei/eslint-zod/pull/536) by [@marcalexiei](https://github.com/marcalexiei))

- **consistent-import:** Drop the `named` syntax from `eslint-plugin-zod-core`, whose fix imported a `z` that `zod/v4/core` does not export ([#559](https://github.com/marcalexiei/eslint-zod/pull/559) by [@abrahamguo](https://github.com/abrahamguo))

- Keep `tsc -b` output out of the published packages ([#538](https://github.com/marcalexiei/eslint-zod/pull/538) by [@marcalexiei](https://github.com/marcalexiei))

### ♻️ Refactors

- Drop the `@typescript-eslint/utils` dependency, and with it its required `eslint` and `typescript` peers ([#560](https://github.com/marcalexiei/eslint-zod/pull/560) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.1.0)

## 2.0.1

### 📦 Dependencies

- [`@eslint-zod/utils@6.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.0.1)

## 2.0.0

### 💥 Breaking changes

- Publish ESM only and require Node `^20.19 || ^22.12 || >=24`; CommonJS configs still load the package through `require()`, under `.default`. ([#475](https://github.com/marcalexiei/eslint-zod/pull/475) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@6.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%406.0.0)

## 1.1.4

### 📦 Dependencies

- [`@eslint-zod/utils@5.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.3.0)

## 1.1.3

### 📦 Dependencies

- [`@eslint-zod/utils@5.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.2.0)

## 1.1.2

### 📦 Dependencies

- [`@eslint-zod/utils@5.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.1.0)

## 1.1.1

### 📦 Dependencies

- [`@eslint-zod/utils@5.0.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.0.1)

## 1.1.0

### ✨ Features

- Add `prefer-validate` with suggestions for success-only synchronous and asynchronous parsing ([#435](https://github.com/marcalexiei/eslint-zod/pull/435) by [@ulrichstark](https://github.com/ulrichstark))

### 📦 Dependencies

- [`@eslint-zod/utils@5.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%405.0.0)

## 1.0.14

### 📦 Dependencies

- [`@eslint-zod/utils@4.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%404.0.0)

## 1.0.13

### 📦 Dependencies

- [`@eslint-zod/utils@3.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.3.0)

## 1.0.12

### 📦 Dependencies

- [`@eslint-zod/utils@3.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.2.0)

## 1.0.11

### 🧹 Chores

- Migrate to `changesets` v3 ([#404](https://github.com/marcalexiei/eslint-zod/pull/404) by [@marcalexiei](https://github.com/marcalexiei))

  Changelog entries no longer carry a `Thanks @…!` attribution; the pull request and commit links are unchanged.

### 📦 Dependencies

- [`@eslint-zod/utils@3.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.1.0)

## 1.0.10

### 🐛 Fixes

- `consistent-import` alias collision between two zod sources ([#376](https://github.com/marcalexiei/eslint-zod/pull/376) by [@marcalexiei](https://github.com/marcalexiei))

  Every rewritten import group received the alias `z`, so a file importing from two sources was fixed into two `import * as z` declarations.
  Each group now gets a distinct alias.

### 📦 Dependencies

- [`@eslint-zod/utils@3.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%403.0.0)

## 1.0.9

### 📦 Dependencies

- [`@eslint-zod/utils@2.5.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.5.0)

## 1.0.8

### 📦 Dependencies

- [`@eslint-zod/utils@2.4.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.4.0)

## 1.0.7

### 📦 Dependencies

- [`@eslint-zod/utils@2.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.3.0)

## 1.0.6

### 📦 Dependencies

- [`@eslint-zod/utils@2.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.2.0)

## 1.0.5

### 🧹 Chores

- Use GitHub env for OIDC publishing ([#327](https://github.com/marcalexiei/eslint-zod/pull/327) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.2`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.2)

## 1.0.4

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.1`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.1)

## 1.0.3

### 📦 Dependencies

- [`@eslint-zod/utils@2.1.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.1.0)

## 1.0.2

### ♻️ Refactors

- Update rule builder imports to per-file `@eslint-zod/utils/rule-builders/*` paths ([#315](https://github.com/marcalexiei/eslint-zod/pull/315) by [@nimaebra](https://github.com/nimaebra))

### 📦 Dependencies

- [`@eslint-zod/utils@2.0.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%402.0.0)

## 1.0.1

### 📦 Dependencies

- [`@eslint-zod/utils@1.3.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.3.0)

## 1.0.0

### 💥 Breaking changes

- Initial release ([#293](https://github.com/marcalexiei/eslint-zod/pull/293) by [@marcalexiei](https://github.com/marcalexiei))

### 📦 Dependencies

- [`@eslint-zod/utils@1.2.0`](https://github.com/marcalexiei/eslint-zod/releases/tag/%40eslint-zod%2Futils%401.2.0)
