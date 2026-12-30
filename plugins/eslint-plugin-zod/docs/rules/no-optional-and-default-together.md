# zod/no-optional-and-default-together

📝 Disallow using both `.optional()` and `.default()` on the same Zod schema.

💼 This rule is enabled in the following configs: ✅ `recommended`, 🔒 `strict`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

## Rule Details

This rule reports when both `.optional()` and `.default()` are used on the same Zod schema.
Since having a default value implicitly makes a schema optional, using both methods is redundant.

The two are only paired on the same schema:
in `z.string().optional().array().default([])` the `.array()` between them makes it a different one, so nothing is reported.

A chain continuing from a local schema is paired with that schema's methods:
with `const num = z.number().optional()`, `num.default(1)` is reported, and the message names `num`.
The fix only removes a call written at the continuing chain:
the variable's own calls are shared with its other uses, so when the method to remove sits behind it, nothing is fixed.
Nor is it when removing the call would leave only the variable, since registering the result would then register the shared schema.

A pair written entirely behind the variable is reported there.

On an imported schema only a pair written in the same chain is reported, as in `importedSchema.optional().default(1)`,
and it is never fixed: what the import already calls is unknown.
This needs the file to import Zod too.

`.nonoptional()` undoes both, so neither is paired with one after it.
Nothing is paired past a method that does not return a schema, such as `.parse()`.

## Options

<!-- begin auto-generated rule options list -->

| Name              | Description                                           | Type   | Choices                       |
| :---------------- | :---------------------------------------------------- | :----- | :---------------------------- |
| `preferredMethod` | Determines which method to keep when both are present | String | `none`, `default`, `optional` |

<!-- end auto-generated rule options list -->

### `preferredMethod: 'none'` (default)

Reports the error without providing an automatic fix.
This allows developers to manually decide how to resolve the issue.

### `preferredMethod: 'default'`

Reports the error and provides an automatic fix that removes `.optional()` and keeps `.default()`.
There is no fix when another method sits between `.default()` and a later `.optional()`:
in `.default(4).refine(check).optional()` the `.optional()` accepts a missing value when the check rejects the default.

### `preferredMethod: 'optional'`

Reports the error and provides an automatic fix that removes `.default()` and keeps `.optional()`.

## Examples

### `preferredMethod: 'none'`

#### ✅ Valid

```ts
z.string().default('Hello World');

z.string().optional();

z.string();

z.string().trim().toLowerCase().default('hello');

z.string().trim().toLowerCase().optional();
```

#### ❌ Invalid

```ts
z.string().optional().default('Hello World');

z.string().default('Hello World').optional();

z.string().trim().optional().default('hello');

z.number().optional().default(42);

importedSchema.optional().default(42);
```

### `preferredMethod: 'default'`

#### ✅ Valid

```ts
z.string().default('Hello World');

z.string().optional();

z.string();
```

#### ❌ Invalid

```ts
// Automatically fixed to: z.string().default("Hello World")
z.string().optional().default('Hello World');

// Automatically fixed to: z.string().default("Hello World")
z.string().default('Hello World').optional();

// Automatically fixed to: z.string().trim().default("hello")
z.string().trim().optional().default('hello');

// Automatically fixed to: z.number().default(42)
z.number().optional().default(42);
```

### `preferredMethod: 'optional'`

#### ✅ Valid

```ts
z.string().default('Hello World');

z.string().optional();

z.string();
```

#### ❌ Invalid

```ts
// Automatically fixed to: z.string().optional()
z.string().optional().default('Hello World');

// Automatically fixed to: z.string().optional()
z.string().default('Hello World').optional();

// Automatically fixed to: z.string().trim().optional()
z.string().trim().default('hello').optional();

// Automatically fixed to: z.number().optional()
z.number().default(42).optional();
```

## Limitations

The rule deliberately ignores `z.exactOptional(schema).default(value)`.
The redundancy it reports is that `.default()` already makes a field optional, so `.optional()` adds nothing.
That argument does not carry over to `exactOptional`, which rejects an explicitly-passed `undefined` while allowing the key to be absent.
`.default()` accepts that `undefined` and substitutes the default, so the two are a real, if unusual, combination rather than a redundancy.

No fix is offered when a later `.unwrap()`, `.removeDefault()`, `.removeCatch()` or `.apply()` could depend on the removed wrapper.
The same applies through a local variable.
A schema passed, stored or returned counts as read when the file reads such a member anywhere.
A read in another file cannot be checked.
No fix is offered when it would bring back metadata the removed call dropped.

## When Not To Use It

If you have a specific use case that requires both `.optional()` and `.default()` in your schema, you may want to disable this rule.
However, this is generally not recommended as it creates redundant and potentially confusing code.

## Further Reading

- [Zod - Defaults](https://zod.dev/api?id=defaults)
- [Zod - Optionals](https://zod.dev/api?id=optionals)
