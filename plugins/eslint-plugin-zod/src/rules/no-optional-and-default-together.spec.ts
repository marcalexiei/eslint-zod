import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noOptionalAndDefaultTogether } from './no-optional-and-default-together.js';

const ruleTester = new RuleTester();

ruleTester.run(noOptionalAndDefaultTogether.name, noOptionalAndDefaultTogether, {
  valid: [
    {
      name: 'optional and default on either side of unwrap()',
      code: dedent`
        import * as z from 'zod';
        z.string().optional().unwrap().default('x');
      `,
    },
    {
      name: 'optional and default on either side of apply()',
      code: dedent`
        import * as z from 'zod';
        z.string().optional().apply((schema) => schema).default('x');
      `,
    },
    {
      name: 'optional and default on either side of a type change',
      code: dedent`
          import * as z from 'zod';
          z.string().optional().array().default([]);
          z.string().default("x").array().optional();
        `,
    },
    {
      name: 'schema with only default',
      code: dedent`
          import { string } from 'zod';
          z.string().default("Hello World")
        `,
    },
    {
      name: 'schema with only default (named)',
      code: dedent`
          import { string } from 'zod';
          string().default("Hello World")
        `,
    },
    {
      name: 'schema with only default (named z)',
      code: dedent`
          import { z } from 'zod';
          z.string().default("Hello World")
        `,
    },
    {
      name: 'schema with only optional',
      code: dedent`
          import { string } from 'zod';
          z.string().optional();
        `,
    },
    {
      name: 'schema with neither default nor optional',
      code: dedent`
          import * as z from 'zod';
          z.string();
        `,
    },
    {
      name: 'schema with other methods',
      code: dedent`
          import * as z from 'zod';
          z.string().min(5).max(10);
        `,
    },
    {
      name: 'complex schema with only default',
      code: dedent`
          import * as z from 'zod';
          z.string().trim().toLowerCase().default("hello")
        `,
    },
    {
      name: 'complex schema with only optional',
      code: dedent`
          import * as z from 'zod';
          z.string().trim().toLowerCase().optional();
        `,
    },
    {
      name: 'object schema with different properties',
      code: dedent`
          import * as z from 'zod';
          z.object({ a: z.string().optional(), b: z.string().default("b") });
        `,
    },
    {
      name: 'with nullable - should not error',
      code: dedent`
          import * as z from 'zod';
          z.string().nullable().default("hello")
        `,
    },
    {
      name: 'with nullish - should not error',
      code: dedent`
          import * as z from 'zod';
          z.string().nullish();
        `,
    },
    {
      name: 'with nullish - should not error (named)',
      code: dedent`
          import { string } from 'zod';
          string().nullish();
        `,
    },
    {
      name: 'should not report non-z chaining',
      code: dedent`
          import * as z from 'zod';
          something.string().optional().default("Test")
        `,
    },
    {
      // `exactOptional` rejects an explicit `undefined`;
      // `.default()` accepts and replaces it — not a redundancy
      name: 'exactOptional with default - should not error',
      code: dedent`
          import * as z from 'zod';
          z.exactOptional(z.string()).default("Test")
        `,
    },
    {
      name: 'computed factory access',
      code: dedent`
          import * as z from 'zod';
          z['string']();
        `,
    },
    {
      name: 'a type change between a const binding and the local chain',
      code: dedent`
        import * as z from 'zod';
        const num = z.number().optional();
        export const schema = num.array().default([]);
      `,
    },
    {
      name: 'default() or optional() after nonoptional()',
      code: dedent`
        import * as z from 'zod';
        z.string().optional().nonoptional().default('a');
        z.string().default('a').nonoptional().optional();
        const opt = z.string().optional();
        const required = opt.nonoptional();
        export const schema = required.default('a');
      `,
    },
    {
      name: 'default() called on a parse result',
      code: dedent`
        import * as z from 'zod';
        const schema = z.object({ d: z.any() }).optional();
        schema.parse(input).default('a');
      `,
    },
    {
      name: 'imported schema with the two on either side of a type change',
      code: dedent`
        import * as z from 'zod';
        import { id } from './schemas.js';
        export const schema = z.object({ ids: id.optional().array().default([]) });
      `,
    },
    {
      name: 'chain on an import that may not be a schema',
      code: dedent`
        import * as z from 'zod';
        import Joi from 'joi';
        import { makeSchema } from './schemas.js';
        Joi.string().optional().default('a');
        makeSchema().optional().default('a');
      `,
    },
    {
      name: 'chain on an import in a file without zod',
      code: dedent`
        import { flag } from './flags.js';
        flag.optional().default('a');
      `,
    },
  ],
  invalid: [
    {
      name: 'property of a local schema',
      code: dedent`
        import * as z from 'zod';
        const user = z.object({ a: z.string() });
        user.shape.a.optional().default('x');
      `,
      options: [{ preferredMethod: 'default' }],
      errors: [{ messageId: 'noOptionalAndDefaultTogetherRemoveMethod' }],
      output: dedent`
        import * as z from 'zod';
        const user = z.object({ a: z.string() });
        user.shape.a.default('x');
      `,
    },
    {
      name: 'a pair on a const binding that is parsed is reported once',
      code: dedent`
        import * as z from 'zod';
        const base = z.string().optional().default('a');
        base.parse(input);
      `,
      errors: [{ messageId: 'noOptionalAndDefaultTogether', line: 2 }],
      output: null,
    },
    {
      name: 'no fix when it would bring back a dropped description',
      options: [{ preferredMethod: 'optional' }],
      code: dedent`
        import * as z from 'zod';
        z.string().optional().describe('a').default('b');
      `,
      errors: [
        { messageId: 'noOptionalAndDefaultTogetherRemoveMethod', data: { method: 'default' } },
      ],
      output: null,
    },
    {
      name: 'no fix across openapi(), added by zod-to-openapi and treated like zod metadata',
      options: [{ preferredMethod: 'optional' }],
      code: dedent`
        import * as z from 'zod';
        z.string().optional().openapi({ example: 'ada' }).default('ada');
      `,
      errors: [
        { messageId: 'noOptionalAndDefaultTogetherRemoveMethod', data: { method: 'default' } },
      ],
      output: null,
    },
    {
      name: 'no fix before removeDefault(), which reads the removed wrapper',
      options: [{ preferredMethod: 'optional' }],
      code: dedent`
        import * as z from 'zod';
        z.string().optional().default('a').removeDefault();
      `,
      errors: [
        { messageId: 'noOptionalAndDefaultTogetherRemoveMethod', data: { method: 'default' } },
      ],
      output: null,
    },
    {
      name: 'no fix before unwrap(), which reads the removed wrapper',
      options: [{ preferredMethod: 'default' }],
      code: dedent`
        import * as z from 'zod';
        z.string().default('a').optional().unwrap();
      `,
      errors: [
        { messageId: 'noOptionalAndDefaultTogetherRemoveMethod', data: { method: 'optional' } },
      ],
      output: null,
    },
    {
      name: 'optional then default - preferredMethod: none (explicit)',
      code: dedent`
          import * as z from 'zod';
          z.string().optional().default("Hello World")
        `,
      options: [{ preferredMethod: 'none' }],
      errors: [{ messageId: 'noOptionalAndDefaultTogether' }],
      output: null,
    },
    {
      name: 'optional then default - preferredMethod: none (explicit)',
      code: dedent`
          import { z } from 'zod';
          z.string().optional().default("Hello World")
        `,
      options: [{ preferredMethod: 'none' }],
      errors: [{ messageId: 'noOptionalAndDefaultTogether' }],
      output: null,
    },
    {
      name: 'optional then default - preferredMethod: none (explicit)',
      code: dedent`
          import { string } from 'zod';
          string().optional().default("Hello World")
        `,
      options: [{ preferredMethod: 'none' }],
      errors: [{ messageId: 'noOptionalAndDefaultTogether' }],
      output: null,
    },
    {
      name: 'optional then default - default option (no fix)',
      code: dedent`
          import * as z from 'zod';
          z.string().optional().default("Hello World")
        `,
      errors: [{ messageId: 'noOptionalAndDefaultTogether' }],
      output: null,
    },
    {
      name: 'default then optional - default option (no fix)',
      code: dedent`
          import * as z from 'zod';
          z.string().default("Hello World").optional()
        `,
      errors: [{ messageId: 'noOptionalAndDefaultTogether' }],
      output: null,
    },
    {
      name: 'optional then default - preferredMethod: default',
      code: dedent`
          import * as z from 'zod';
          z.string().optional().default("Hello World")
        `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.string().default("Hello World")
        `,
    },
    {
      name: 'default then optional - preferredMethod: default',
      code: dedent`
          import * as z from 'zod';
          z.string().default("Hello World").optional();
        `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.string().default("Hello World");
        `,
    },
    {
      name: 'optional then default - preferredMethod: optional',
      code: dedent`
          import * as z from 'zod';
          z.string().optional().default("Hello World");
        `,
      options: [{ preferredMethod: 'optional' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.string().optional();
        `,
    },
    {
      name: 'default then optional - preferredMethod: optional',
      code: dedent`
          import * as z from 'zod';
          z.string().default("Hello World").optional();
        `,
      options: [{ preferredMethod: 'optional' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.string().optional();
        `,
    },
    {
      name: 'with other methods in between - preferredMethod: default',
      code: dedent`
          import * as z from 'zod';
          z.string().optional().describe("Greeting").default("Hello World");
        `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.string().describe("Greeting").default("Hello World");
        `,
    },
    {
      name: 'with other methods in between - preferredMethod: optional',
      code: dedent`
          import * as z from 'zod';
          z.string().default("Hello World").describe("Greeting").optional();
        `,
      options: [{ preferredMethod: 'optional' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.string().describe("Greeting").optional();
        `,
    },
    {
      name: 'complex chain - optional then default - preferredMethod: default',
      code: dedent`
          import * as z from 'zod';
          z.string().trim().toLowerCase().optional().default("hello");
        `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.string().trim().toLowerCase().default("hello");
        `,
    },
    {
      name: 'complex chain - default then optional - preferredMethod: optional',
      code: dedent`
          import * as z from 'zod';
          z.string().trim().toLowerCase().default("hello").optional();
        `,
      options: [{ preferredMethod: 'optional' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.string().trim().toLowerCase().optional();
        `,
    },
    {
      name: 'number schema - optional then default',
      code: dedent`
          import * as z from 'zod';
          z.number().optional().default(42);
        `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.number().default(42);
        `,
    },
    {
      name: 'boolean schema - default then optional',
      code: dedent`
          import * as z from 'zod';
          z.boolean().default(true).optional();
        `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.boolean().default(true);
        `,
    },
    {
      name: 'optional wrapper then default - preferredMethod: default (reported without a fix)',
      code: dedent`
          import * as z from 'zod';
          z.optional(z.string()).default("Hello World");
        `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: null,
    },
    {
      name: 'optional wrapper then default - preferredMethod: default (named import)',
      code: dedent`
          import { optional, string } from 'zod';
          optional(string()).default("Hello World");
        `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: null,
    },
    {
      name: 'optional wrapper then default - preferredMethod: optional',
      code: dedent`
          import * as z from 'zod';
          z.optional(z.string()).default("Hello World");
        `,
      options: [{ preferredMethod: 'optional' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.optional(z.string());
        `,
    },
    {
      name: 'default then optional after a property access - preferredMethod: optional',
      code: dedent`
          import * as z from 'zod';
          z.object({ a: z.string() }).shape.a.default("Hello World").optional();
        `,
      options: [{ preferredMethod: 'optional' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
        },
      ],
      output: dedent`
          import * as z from 'zod';
          z.object({ a: z.string() }).shape.a.optional();
        `,
    },
    {
      name: 'comment inside the removed method — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.string() /* keep */ .optional().default('a');
      `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        { messageId: 'noOptionalAndDefaultTogetherRemoveMethod', data: { method: 'optional' } },
      ],
      output: null,
    },
    {
      name: 'default on a const binding that is already optional',
      code: dedent`
        import * as z from 'zod';
        const num = z.number().optional();
        export const schema = num.default(1);
      `,
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherOnBinding',
          data: { binding: 'num', method: 'optional' },
          line: 3,
        },
      ],
    },
    {
      name: 'no fix when the method to remove sits behind the binding',
      options: [{ preferredMethod: 'default' }],
      code: dedent`
        import * as z from 'zod';
        const num = z.number().optional();
        export const schema = num.default(1);
      `,
      errors: [{ messageId: 'noOptionalAndDefaultTogetherOnBinding', line: 3 }],
      output: null,
    },
    {
      name: 'the local half is removed when it is the one to remove',
      options: [{ preferredMethod: 'optional' }],
      code: dedent`
        import * as z from 'zod';
        const num = z.number().optional();
        export const schema = num.min(0).default(1);
      `,
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
          line: 3,
        },
      ],
      output: dedent`
        import * as z from 'zod';
        const num = z.number().optional();
        export const schema = num.min(0);
      `,
    },
    {
      name: 'both written on an imported schema',
      code: dedent`
        import * as z from 'zod';
        import { id, user } from './schemas.js';
        export const schema = z.object({
          id: id.optional().default('a'),
          name: user.shape.name.default('b').optional(),
        });
        export const parsed = id.optional().default('a').parse(input);
      `,
      errors: [
        { messageId: 'noOptionalAndDefaultTogether', line: 4 },
        { messageId: 'noOptionalAndDefaultTogether', line: 5 },
        { messageId: 'noOptionalAndDefaultTogether', line: 7 },
      ],
    },
    ...(['default', 'optional'] as const).map((preferredMethod) => ({
      name: `no fix on an imported schema with preferredMethod: ${preferredMethod}`,
      code: dedent`
        import * as z from 'zod';
        import { id } from './schemas.js';
        export const schema = z.object({ id: id.optional().default('a') });
      `,
      options: [{ preferredMethod }] as const,
      errors: [{ messageId: 'noOptionalAndDefaultTogetherRemoveMethod' as const, line: 3 }],
      output: null,
    })),
    {
      name: 'both behind the binding stay on the binding',
      code: dedent`
        import * as z from 'zod';
        const num = z.number().optional().default(1);
        export const schema = num.describe('n');
      `,
      errors: [{ messageId: 'noOptionalAndDefaultTogether', line: 2 }],
    },
    {
      name: 'a pair behind the binding does not hide one written at the chain',
      code: dedent`
        import * as z from 'zod';
        const num = z.number().optional().default(1);
        export const schema = num.default(2).optional();
      `,
      errors: [
        { messageId: 'noOptionalAndDefaultTogether', line: 2 },
        { messageId: 'noOptionalAndDefaultTogether', line: 3 },
      ],
    },
    {
      name: 'a pair behind the binding and a type change leave the calls after it',
      code: dedent`
        import * as z from 'zod';
        const list = z.string().optional().default('a').array().optional();
        export const schema = list.default([]);
      `,
      errors: [
        { messageId: 'noOptionalAndDefaultTogether', line: 2 },
        {
          messageId: 'noOptionalAndDefaultTogetherOnBinding',
          data: { binding: 'list', method: 'optional' },
          line: 3,
        },
      ],
    },
    {
      name: 'no fix when only the shared schema would be left',
      code: dedent`
        import * as z from 'zod';
        const num = z.number().default(1);
        export const schema = num.optional().register(registry, { id: 's' });
      `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: null,
    },
    {
      name: 'no fix when what sits in between may reject the default',
      code: dedent`
        import * as z from 'zod';
        z.number().default(4).refine((v) => v !== 4).optional();
      `,
      options: [{ preferredMethod: 'default' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'optional' },
        },
      ],
      output: null,
    },
    {
      name: 'no fix when brand() would return the shared schema',
      code: dedent`
        import * as z from 'zod';
        const num = z.number().optional();
        export const schema = num.brand<'a'>().default(1);
      `,
      options: [{ preferredMethod: 'optional' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
        },
      ],
      output: null,
    },
    {
      name: 'no fix for a parenthesized receiver',
      code: dedent`
        import * as z from 'zod';
        const num = z.number().optional();
        export const schema = ((num.min(0))).default(1);
      `,
      options: [{ preferredMethod: 'optional' }],
      errors: [
        {
          messageId: 'noOptionalAndDefaultTogetherRemoveMethod',
          data: { method: 'default' },
        },
      ],
      output: null,
    },
  ],
});
