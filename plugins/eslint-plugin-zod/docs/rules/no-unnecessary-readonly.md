# zod/no-unnecessary-readonly

📝 Disallow `.readonly()` on schemas whose output is already immutable.

💼 This rule is enabled in the 🔒 `strict` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

## Rule Details

`.readonly()` on an already-immutable schema has no effect on the inferred type — `Readonly<string>` is just `string` — or on the parsed value, since freezing a primitive is a no-op.
It does add `readOnly: true` to the output of `z.toJSONSchema()`, so removing it is offered as a suggestion rather than an autofix.

This rule flags `.readonly()` when the schema it wraps is already immutable:

- primitives / scalars (`z.string()`, `z.number()`, `z.boolean()`, `z.bigint()`, `z.literal()`, `z.enum()`, number sub-types such as `z.int()`, top-level string formats such as `z.email()`, …)
- a schema that is already `readonly` (a doubled `.readonly().readonly()`)

Coerced primitives such as `z.coerce.number()` are also immutable.

Immutability is looked up through passthrough wrappers, so `z.optional(z.string()).readonly()` is flagged too.

## Why?

Keeping `readonly` only where it matters makes the deliberate uses stand out:

```ts
import * as z from 'zod';

const config = z.object({ name: z.string() }).readonly(); // meaningful
const name = z.string().readonly(); // noise — same type as z.string()
```

## Examples

### ❌ Invalid

```ts
import * as z from 'zod';

z.string().readonly();
z.number().min(2).readonly();
z.enum(['a', 'b']).readonly();
z.object({ foo: z.string().readonly() });
z.object({}).readonly().readonly(); // doubled
```

### ✅ Valid

```ts
import * as z from 'zod';

// readonly is meaningful on mutable outputs
z.object({ a: z.string() }).readonly();
z.array(z.string()).readonly();
z.map(z.string(), z.number()).readonly();
z.date().readonly(); // freezes the parsed Date
```

## Suggestions

The suggestion removes the unnecessary `.readonly()` call, keeping the rest of the chain:

```ts
// Before
z.string().readonly().optional();
// After
z.string().optional();
```

The rule does **not** report when it cannot determine the wrapped schema's immutability — e.g. after a `.transform()`, `.pipe()` or `.apply()` (the output type may change) or when the schema is referenced through a variable.
An earlier `.readonly()` does not count past `.default()` or `.catch()`, which return their value without running it,
or past `.overwrite()`, `.superRefine()` or a `.check()` that may rewrite it.

No suggestion is offered when a later `.unwrap()`, `.removeDefault()`, `.removeCatch()` or `.apply()` could depend on the wrapper.
The same applies through a local variable.
A schema passed, stored or returned counts as read when the file reads such a member anywhere.
A read in another file cannot be checked.
No suggestion is offered when it would bring back metadata the removed call dropped.

## When Not To Use It

You may want to disable this rule if you deliberately keep `.readonly()` on every schema for stylistic uniformity,
or if you rely on `readOnly` in generated JSON Schema.

## Further Reading

- [Zod – Readonly](https://zod.dev/api?id=readonly)
