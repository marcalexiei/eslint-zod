# zod/union-intersection-style

📝 Enforce consistent Zod union and intersection style.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

## Rule Details

This rule enforces one style for Zod unions and intersections:
the function style (`z.union([a, b])`, `z.intersection(a, b)`) or the method style (`a.or(b)`, `a.and(b)`).

## Options

<!-- begin auto-generated rule options list -->

| Name    | Description                                        | Type   | Choices              |
| :------ | :------------------------------------------------- | :----- | :------------------- |
| `style` | Decides which style for zod union and intersection | String | `function`, `method` |

<!-- end auto-generated rule options list -->

`function` is the default: it is the style the Zod docs use, and the only one that can list more than two union members.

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

// no method spelling, so not reported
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

The fix only moves the operands, so a chain stays nested:
`a.or(b).or(c)` becomes `z.union([z.union([a, b]), c])`, since flattening it would change the schema's `options`.

The rule reports without fixing when the call has explicit type arguments, optional chaining, a spread or extra argument, or a comment outside the operands. Also:

- `function`: when no `z` namespace or named `union` / `intersection` import from the receiver's source is in scope, or the chain uses a computed member (`z['string']().or(b)`).
- `method`: when the receiver is not provably a `zod` schema (`zod/mini` and `zod/v4/core` schemas have no `.or()` / `.and()`), or would need parentheses.

Calls whose `z` is shadowed or imported only as a type are ignored.

## Further Reading

- [Zod – Unions](https://zod.dev/api?id=unions)
- [Zod – Intersections](https://zod.dev/api?id=intersections)
