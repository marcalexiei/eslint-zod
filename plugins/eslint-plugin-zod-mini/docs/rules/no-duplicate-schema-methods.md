# zod-mini/no-duplicate-schema-methods

📝 Disallow calling the same schema method more than once in a single chain.

💼 This rule is enabled in the following configs: ✅ `recommended`, 🔒 `strict`.

<!-- end auto-generated rule header -->

## Rule Details

This rule disallows calling the same Zod Mini schema method more than once within a single method chain. Duplicate calls are almost always a mistake — they indicate redundant or conflicting configuration.

Methods that are designed to be chained multiple times, such as `.check()` (and its alias `.with()`), `.brand()` and `.register()`, are excluded from this check.

Since most of `zod/mini`'s API is passed to `.check()` rather than chained,
the rule also reports a check argument that repeats an earlier one in the same schema,
whether within one `.check()` call or across several.
Only checks whose second application is redundant are compared:
`trim()`, `toLowerCase()`, `toUpperCase()`, `describe()`, and `normalize()` with the same form (no argument means `'NFC'`).
A form that is neither a string nor a constant bound to one is not compared.

A repeat is reported only while the earlier check is still in effect:

- `trim()` ends at `normalize()`, `overwrite()`, a callback check, or a custom check that is not a zod call.
- `toLowerCase()`, `toUpperCase()` and `normalize()` end at those and at each other.
- `describe()` ends at `.register()`, a custom check, and any `z.meta()` but an inline object without `description`.

`.apply()` may return any schema, so what follows it is never compared with what precedes it.
Nothing is compared past a method that does not return a schema, such as `.parse()`.

Repeated bounds such as `z.minLength(1)` are reported by [`no-conflicting-checks`](./no-conflicting-checks.md).

A chain continuing from a local schema is compared with that schema's chain:
with `const trimmed = z.string().check(z.trim())`, `trimmed.check(z.trim())` is reported, and the message names `trimmed`.
Across the variable only an identical check repeats, so redescribing a shared schema (`z.describe('b')` on `z.describe('a')`) is not reported.
`.clone()` is never compared across the variable, since it makes a distinct schema each time.
A repeat written entirely behind the variable is reported there, once.
A schema is followed only through a variable that is declared once and never reassigned.

## Examples

### ❌ Invalid

```ts
import * as z from 'zod/mini';

const aSchema = z.string().clone().clone();
//                                ^^^^^^^^ duplicate .clone()

const bSchema = z.string().check(z.toLowerCase(), z.trim(), z.toLowerCase());
//                                                          ^^^^^^^^^^^^^^^ duplicate toLowerCase()

const cSchema = z.string().check(z.normalize()).check(z.normalize('NFC'));
//                                                    ^^^^^^^^^^^^^^^^^^ duplicate normalize()
```

### ✅ Valid

```ts
import * as z from 'zod/mini';

const aSchema = z.string().brand('MyBrand');

// .check() is excluded — chaining multiple .check() calls is intentional in zod/mini
const bSchema = z.string().check(z.minLength(1)).check(z.maxLength(10));

// normalize() with different forms
const cSchema = z.string().check(z.normalize('NFD'), z.normalize('NFC'));

// accumulating checks: both patterns must match
const dSchema = z.string().check(z.regex(/^a/), z.regex(/z$/));

// overwrite() may add whitespace back, so the second trim() is needed
const eSchema = z.string().check(
  z.trim(),
  z.overwrite((s) => ` ${s} `),
  z.trim(),
);
```

## When Not To Use It

If you intentionally call the same method twice (e.g. to override a constraint set elsewhere via composition), you can disable this rule for that line.
