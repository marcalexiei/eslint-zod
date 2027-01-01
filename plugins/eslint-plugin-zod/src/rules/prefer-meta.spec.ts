import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { preferMeta } from './prefer-meta.js';

const ruleTester = new RuleTester();

ruleTester.run(preferMeta.name, preferMeta, {
  valid: [
    {
      name: 'method of a parse result',
      code: dedent`
        import * as z from 'zod';
        z.any().parse(input).describe('label');
      `,
    },
    {
      name: 'namespace import',
      code: dedent`
        import * as z from 'zod';
        z.string().meta({ description: "desc" });
      `,
    },
    {
      name: 'named import',
      code: dedent`
        import { string } from 'zod';
        string().meta({ description: "desc" });
      `,
    },
    {
      name: 'named z import',
      code: dedent`
        import { z } from 'zod';
        z.string().meta({ description: "desc" });
      `,
    },
    {
      name: 'valid usage (not last method)',
      code: dedent`
        import * as z from 'zod';
        z.string().meta({ description: "desc" }).trim();
      `,
    },
    {
      name: 'valid usage (not last method) (named)',
      code: dedent`
        import { string } from 'zod';
        string().meta({ description: "desc" }).trim();
      `,
    },
    {
      name: 'No meta... no error',
      code: dedent`
        import * as z from 'zod';
        z.string().min(5).max(10);;
      `,
    },
    {
      // https://github.com/marcalexiei/eslint-zod/issues/121
      name: 'ignores non-zod describe methods',
      code: dedent`
        import { test } from "@playwright/test";
        test.describe("test", () => {});
      `,
    },
    {
      name: 'not triggered on zod/mini import',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.describe('asd'));
      `,
    },
  ],

  invalid: [
    {
      name: 'a property of a schema variable',
      code: dedent`
        import * as z from 'zod';
        const user = z.object({ id: z.string() });
        user.shape.id.describe('desc');
      `,
      errors: [{ messageId: 'preferMeta' }],
      output: dedent`
        import * as z from 'zod';
        const user = z.object({ id: z.string() });
        user.shape.id.meta({ description: 'desc' });
      `,
    },
    {
      name: 'describe with string (namespace import)',
      code: dedent`
        import * as z from 'zod';
        z.string().describe("desc").trim();
      `,
      errors: [{ messageId: 'preferMeta' }],
      output: dedent`
        import * as z from 'zod';
        z.string().meta({ description: "desc" }).trim();
      `,
    },
    {
      name: 'describe with string (named import)',
      code: dedent`
        import { string } from 'zod';
        string().describe("desc").trim();
      `,
      errors: [{ messageId: 'preferMeta' }],
      output: dedent`
        import { string } from 'zod';
        string().meta({ description: "desc" }).trim();
      `,
    },
    {
      name: 'describe with string (named z import)',
      code: dedent`
        import { z } from 'zod';
        z.string().describe("desc").trim();
      `,
      errors: [{ messageId: 'preferMeta' }],
      output: dedent`
        import { z } from 'zod';
        z.string().meta({ description: "desc" }).trim();
      `,
    },
    {
      name: 'describe with literal',
      code: dedent`
        import * as z from 'zod';
        const desc = 'desc';
        z.string().describe(\`desc\${desc}\`).trim();
      `,
      errors: [{ messageId: 'preferMeta' }],
      output: dedent`
        import * as z from 'zod';
        const desc = 'desc';
        z.string().meta({ description: \`desc\${desc}\` }).trim();
      `,
    },
    {
      name: 'describe with variable',
      code: dedent`
        import * as z from 'zod';
        const desc = 'desc';
        z.string().describe(desc).trim()
      `,
      errors: [{ messageId: 'preferMeta' }],
      output: dedent`
        import * as z from 'zod';
        const desc = 'desc';
        z.string().meta({ description: desc }).trim()
      `,
    },
    {
      name: 'standalone describe from a named import — reported without a fix',
      code: dedent`
        import { describe } from 'zod';
        describe("desc");
      `,
      errors: [{ messageId: 'preferMeta' }],
      output: null,
    },
    {
      name: 'spread argument — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.string().describe(...args);
      `,
      errors: [{ messageId: 'preferMeta' }],
      output: null,
    },
  ],
});
