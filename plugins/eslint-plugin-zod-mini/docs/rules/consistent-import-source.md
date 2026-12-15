# zod-mini/consistent-import-source

📝 Enforce consistent source from Zod Mini imports.

💼 This rule is enabled in the 🎨 `stylistic` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

## Rule Details

This rule enforces consistent import sources for Zod Mini across your project.

The rule only applies to imports within the `zod/mini` scope: `'zod/mini'` and `'zod/v4-mini'`.
Imports from `zod`, `zod/v4`, or `zod/v3` are out of scope and are never flagged — use [`zod/consistent-import-source`](../../eslint-plugin-zod/docs/rules/consistent-import-source.md) for those.

Sources added through the [`importSources` setting](../../README.md#importsources) are never reported.
List one in `sources` to require it: imports from the built-in sources are then reported.
A source configured with an `export` is only suggested for an import of that export.
A source in `sources` that is neither built in nor configured is a configuration error.

---

This rule is part of the `stylistic` config only, since equivalent behavior can be enforced by other, more specialized rules.

- <https://eslint.org/docs/latest/rules/no-restricted-imports>
- <https://typescript-eslint.io/rules/no-restricted-imports>

## Options

<!-- begin auto-generated rule options list -->

| Name      | Description                                                                | Type     |
| :-------- | :------------------------------------------------------------------------- | :------- |
| `sources` | Allowed Zod import sources: built-in ones, or ones configured in settings. | String[] |

<!-- end auto-generated rule options list -->

## Examples

### ❌ Invalid

```ts
// When sources is set to ['zod/mini'] (default)
import z from 'zod/v4-mini';

// When sources is set to ['zod/v4-mini']
import z from 'zod/mini';
```

### ✅ Valid

```ts
// Default configuration (sources: ['zod/mini'])
import z from 'zod/mini';

// With sources: ['zod/v4-mini']
import z from 'zod/v4-mini';

// Non-mini zod imports are out of scope and are never flagged
import z from 'zod';
```

## Configuration Examples

### Default Configuration

```json
{
  "rules": {
    "zod-mini/consistent-import-source": "error"
  }
}
```

This will only allow imports from `'zod/mini'`.

### Specific Version Configuration

```json
{
  "rules": {
    "zod-mini/consistent-import-source": [
      "error",
      {
        "sources": ["zod/v4-mini"]
      }
    ]
  }
}
```

This will only allow imports from `'zod/v4-mini'`.

### Requiring a Configured Source

```json
{
  "settings": {
    "zod-mini": {
      "importSources": [{ "source": "~/lib/schemas", "export": "z" }]
    }
  },
  "rules": {
    "zod-mini/consistent-import-source": ["error", { "sources": ["~/lib/schemas"] }]
  }
}
```

This reports every import from `'zod/mini'` and `'zod/v4-mini'`, so Zod Mini is imported through `'~/lib/schemas'` only.

## When Not To Use It

If you need to:

- Use multiple versions of Zod Mini in the same project for compatibility reasons
- Gradually migrate from one version to another
- You are using other rules to achieve this behavior:
  - <https://eslint.org/docs/latest/rules/no-restricted-imports>
  - <https://typescript-eslint.io/rules/no-restricted-imports>
