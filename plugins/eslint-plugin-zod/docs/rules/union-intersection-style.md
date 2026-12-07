# zod/union-intersection-style

📝 Enforce consistent Zod union and intersection style.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

## Rule Details

This rule enforces a single, consistent style for defining Zod unions and intersections: either the function style (`z.union([a, b])`, `z.intersection(a, b)`) or the method style (`a.or(b)`, `a.and(b)`).

## Why?

- **Consistency**: the same schema reads the same way everywhere.
- **Tooling**: the rule is automatically fixable, allowing batch or editor-driven fixes.

## Options

<!-- begin auto-generated rule options list -->

| Name    | Description                                        | Type   | Choices              |
| :------ | :------------------------------------------------- | :----- | :------------------- |
| `style` | Decides which style for zod union and intersection | String | `function`, `method` |

<!-- end auto-generated rule options list -->

You can choose between:

- **Function style**: `z.union([...])` and `z.intersection(...)`
- **Method style**: `.or()` and `.and()`

`function` is used as default because it is the style the Zod docs use, and the only one that can list more than two union members.

## Examples

### `function`

#### ✅ Valid

```ts
z.union([z.string(), z.number()]);

z.intersection(Person, Employee);
```

#### ❌ Invalid

```ts
z.string().or(z.number());

Person.and(Employee);
```

### `method`

#### ✅ Valid

```ts
z.string().or(z.number());

Person.and(Employee);

// these have no method spelling, so they are not reported
z.union([z.string(), z.number(), z.boolean()]);
z.union([z.string(), z.number()], { error: 'Expected a string or a number' });
z.union(options);
```

#### ❌ Invalid

```ts
z.union([z.string(), z.number()]);

z.intersection(Person, Employee);
```

## Autofix Behavior

The fix only moves the operands, so it builds the same schema:

```ts
// Before
z.string().or(z.number()).or(z.boolean());
// After (`function`)
z.union([z.union([z.string(), z.number()]), z.boolean()]);
```

The nested union stays nested: flattening it to `z.union([z.string(), z.number(), z.boolean()])` would change the schema's `options`.

With `style: "function"`, the fix writes against a `z` namespace or a named `union` / `intersection` import in scope. It reports without fixing when there is none, or when the call:

- takes extra or spread arguments: `a.or(...options)`
- has explicit type arguments: `a.or<z.ZodNumber>(b)`
- uses optional chaining: `a?.or(b)`
- has a comment outside the operands: `a./* keep this */or(b)`

With `style: "method"`, it reports without fixing when the call has explicit type arguments, uses optional chaining or has a comment outside the operands.

Calls whose `z` is shadowed by a local binding or imported only as a type are ignored.
