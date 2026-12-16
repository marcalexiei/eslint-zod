# zod/prefer-meta-last

📝 Enforce `.meta()` as last method.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

## Rule Details

This rule enforces that `.meta()` calls should always be the last method in a Zod schema chain.

This promotes a consistent and predictable pattern for schema metadata placement.

## Why?

Placing `.meta()` calls at the end of the schema chain:

1. Makes the schema definition more readable and maintainable
2. Creates a consistent pattern across your codebase
3. Separates the schema's validation logic from its metadata
4. Makes it easier to spot and manage metadata information

## Examples

### ❌ Invalid

```ts
// .meta() followed by other methods
z.string().meta({ description: 'desc' }).trim();

// .meta() in the middle of the chain
z.string().min(5).meta({ foo: 'bar' }).max(10);

// .meta() before transform
z.string()
  .meta({ foo: 'bar' })
  .transform((x) => x.toUpperCase());
```

### ✅ Valid

```ts
// .meta() at the end of the chain
z.string().min(5).max(10).meta({ description: 'my string' });

// Multiple .meta() calls at the end are valid
z.string().min(5).max(10).meta({ a: 1 }).meta({ b: 2 });

// Schema without meta() is valid
z.string().min(5).max(10);
```

## Autofix Behavior

The fix moves every misplaced `.meta()` after the last other schema method, keeping their order,
so a later `.meta()` still overrides an earlier one.
A call that does not return a schema (`.parse()`, `.safeParse()`, `.toJSONSchema()`, …) ends it, so `.meta()` is moved before that call.

Moving `.meta()` past a method that wraps the schema (`.optional()`, `.array()`, `.transform()`) attaches the metadata to the wrapper instead of the inner schema.

Of two metadata calls writing one key, the later wins.
So the fix is withheld past a `.describe()`, `.register()` or `.openapi()` that may write one of `.meta()`'s keys;
with a name (`.openapi('User')`), `.openapi()` may write any key.
`.openapi()` comes from `@hono/zod-openapi` or `zod-to-openapi`,
which keeps a `.meta()` `title` only when `.meta()` is called on what `.openapi()` returns.
So in a chain with `.openapi()`, nothing is moved while a `.meta()` writes a `title` or keys that cannot be read.
A `.meta()` whose keys cannot all be read is never moved, nor is one that writes an `id`, since a later clone drops it.

## When Not To Use It

If you have a specific need to call methods after `.meta()` or if you're working with a codebase that has an established different convention for metadata placement, you might want to disable this rule.

## Further Reading

- [Zod - Schema Metadata](https://zod.dev/metadata)
