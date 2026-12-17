# zod-mini/consistent-object-property-key-style

📝 Enforce consistent Zod Mini object property key style.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

## Rule Details

This rule reports property keys of Zod object schemas written in the other naming style than the configured one:
`snake_case` keys under `camelCase`, and `camelCase` keys under `snake_case`.

It checks the shape passed to `z.object()`, `z.looseObject()` and `z.strictObject()`,
inline or through a local variable (`const shape = { … }; z.object(shape);`).

A key that fits neither style is left alone, since its spelling is usually deliberate:
`_id`, `'Content-Type'`, `userID`, `UserName`, or a numeric key.
A one-word key such as `id` fits both.
Spread elements (`...other`) and computed keys other than a string or a template literal without expressions are ignored.

## Why?

- **Consistency**: one key style across every schema in a codebase.
- **Intent**: a project that maps a snake_case API at its boundary can keep that style in its schemas, and camelCase everywhere else.

## Options

<!-- begin auto-generated rule options list -->

| Name    | Description                                                    | Type     | Choices                   |
| :------ | :------------------------------------------------------------- | :------- | :------------------------ |
| `allow` | Decides which object schema creation methods are checked       | String[] |                           |
| `style` | Decides which naming style to enforce for object property keys | String   | `camelCase`, `snake_case` |

<!-- end auto-generated rule options list -->

- `style` (`"camelCase"` | `"snake_case"`, default `"camelCase"`): the style keys must follow.
- `allow` (array of `"object"` | `"looseObject"` | `"strictObject"`, default: all three): the object factories whose keys are checked.

```json
{
  "rules": {
    "zod-mini/consistent-object-property-key-style": [
      "error",
      { "style": "snake_case", "allow": ["object"] }
    ]
  }
}
```

### Different styles in different folders

ESLint takes one set of options per rule and file, so a style cannot depend on the factory (`z.object()` versus `z.strictObject()`).
Key style follows where the data comes from, so scope it by folder with flat config `files` instead:

```js
export default [
  { rules: { 'zod-mini/consistent-object-property-key-style': ['error', { style: 'camelCase' }] } },
  {
    // Schemas mirroring a snake_case API
    files: ['src/api/**'],
    rules: { 'zod-mini/consistent-object-property-key-style': ['error', { style: 'snake_case' }] },
  },
];
```

## Examples

### ❌ Invalid

```ts
import * as z from 'zod/mini';

z.object({
  user_name: z.string(),
  phone_number: z.string(),
});

z.optional(z.object({ is_active: z.boolean() }));
```

```ts
/* eslint zod-mini/consistent-object-property-key-style: ["error", { "style": "snake_case" }] */
import * as z from 'zod/mini';

z.strictObject({
  userName: z.string(),
});
```

### ✅ Valid

```ts
import * as z from 'zod/mini';

z.object({
  userName: z.string(),
  phoneNumber: z.string(),
});

z.optional(z.object({ isActive: z.boolean() }));

// Neither style, so left alone
z.object({ _id: z.string(), 'Content-Type': z.string() });
```

```ts
/* eslint zod-mini/consistent-object-property-key-style: ["error", { "style": "snake_case" }] */
import * as z from 'zod/mini';

z.strictObject({
  user_name: z.string(),
});
```

## Suggestions

Renaming a key changes which input key the schema reads, so the rename is a suggestion, not an autofix:
data that still sends `user_name` stops parsing once the schema expects `userName`.

A quoted key keeps its quotes, and a shorthand key keeps its value (`{ user_name }` → `{ userName: user_name }`).
No suggestion is offered when the new name is already a key of the same shape.

## When Not To Use It

- Your schemas describe external payloads whose keys you do not control.
- You already enforce key casing on every object with `@typescript-eslint/naming-convention`.

## Further Reading

- [Zod objects](https://zod.dev/api#objects)
