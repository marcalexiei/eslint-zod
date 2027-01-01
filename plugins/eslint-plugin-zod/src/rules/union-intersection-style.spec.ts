import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { unionIntersectionStyle } from './union-intersection-style.js';

const ruleTester = new RuleTester();

ruleTester.run(`${unionIntersectionStyle.name} (function)`, unionIntersectionStyle, {
  valid: [
    {
      name: 'union and intersection functions',
      code: dedent`
        import * as z from 'zod';
        z.union([z.string(), z.number()]);
        z.intersection(z.object({ a: z.string() }), z.object({ b: z.string() }));
      `,
    },
    {
      name: 'named imports',
      code: dedent`
        import { intersection, number, object, string, union } from 'zod';
        union([string(), number()]);
        intersection(object({}), object({}));
      `,
    },
    {
      name: 'ignores `or` and `and` on something that is not a schema',
      code: dedent`
        import * as z from 'zod';
        const query = createQuery();
        query.or(z.string());
        query.where('a').and('b');
      `,
    },
    {
      name: 'ignores a shadowed namespace',
      code: 'import { z } from "zod"; function f(z) { return z.string().or(z.number()); }',
    },
    {
      name: 'ignores a type-only namespace',
      code: 'import type { z } from "zod"; z.string().or(z.number());',
    },
    {
      name: 'ignores a method reached through a property of a parse result',
      code: dedent`
        import * as z from 'zod';
        z.object({ q: z.string() }).parse(input).q.or('a');
      `,
    },
    {
      name: 'ignores a method called on a parse result',
      code: dedent`
        import * as z from 'zod';
        z.custom<{ or: (value: string) => string }>().parse(input).or('a');
      `,
    },
  ],
  invalid: [
    {
      name: 'or',
      code: dedent`
        import * as z from 'zod';
        z.string().or(z.number());
      `,
      errors: [{ messageId: 'useFunction', data: { factory: 'union', method: 'or' } }],
      output: dedent`
        import * as z from 'zod';
        z.union([z.string(), z.number()]);
      `,
    },
    {
      name: 'and',
      code: dedent`
        import * as z from 'zod';
        z.object({ a: z.string() }).and(z.object({ b: z.string() }));
      `,
      errors: [{ messageId: 'useFunction', data: { factory: 'intersection', method: 'and' } }],
      output: dedent`
        import * as z from 'zod';
        z.intersection(z.object({ a: z.string() }), z.object({ b: z.string() }));
      `,
    },
    {
      name: 'keeps the methods before and after',
      code: dedent`
        import * as z from 'zod';
        z.string().min(1).or(z.number()).optional();
      `,
      errors: [{ messageId: 'useFunction' }],
      output: dedent`
        import * as z from 'zod';
        z.union([z.string().min(1), z.number()]).optional();
      `,
    },
    {
      name: 'aliased namespace import — the fix keeps the alias',
      code: dedent`
        import * as zod from 'zod';
        zod.string().or(zod.number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: dedent`
        import * as zod from 'zod';
        zod.union([zod.string(), zod.number()]);
      `,
    },
    {
      name: 'named z import',
      code: dedent`
        import { z } from 'zod';
        z.string().and(z.number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: dedent`
        import { z } from 'zod';
        z.intersection(z.string(), z.number());
      `,
    },
    {
      name: 'a local schema',
      code: dedent`
        import * as z from 'zod';
        const base = z.object({ a: z.string() });
        const extended = base.and(z.object({ b: z.string() }));
        const optional = base.optional().or(z.null());
      `,
      errors: [
        { messageId: 'useFunction', line: 3 },
        { messageId: 'useFunction', line: 4 },
      ],
      output: dedent`
        import * as z from 'zod';
        const base = z.object({ a: z.string() });
        const extended = z.intersection(base, z.object({ b: z.string() }));
        const optional = z.union([base.optional(), z.null()]);
      `,
    },
    {
      name: 'named imports — the fix uses the named factory',
      code: dedent`
        import { number, string, union } from 'zod';
        string().or(number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: dedent`
        import { number, string, union } from 'zod';
        union([string(), number()]);
      `,
    },
    {
      name: 'named imports without the factory — no fix',
      code: dedent`
        import { number, string } from 'zod';
        string().or(number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: null,
    },
    {
      name: 'namespace shadowed where the method is called — no fix',
      code: dedent`
        import * as z from 'zod';
        const base = z.string();
        function f(z: unknown) {
          return base.or(other);
        }
      `,
      errors: [{ messageId: 'useFunction' }],
      output: null,
    },
    {
      name: 'chained calls are fixed one at a time, keeping the nesting',
      code: dedent`
        import * as z from 'zod';
        z.string().or(z.number()).or(z.boolean());
      `,
      errors: [{ messageId: 'useFunction' }, { messageId: 'useFunction' }],
      output: [
        dedent`
          import * as z from 'zod';
          z.union([z.string(), z.number()]).or(z.boolean());
        `,
        dedent`
          import * as z from 'zod';
          z.union([z.union([z.string(), z.number()]), z.boolean()]);
        `,
      ],
    },
    {
      name: 'a parenthesized receiver',
      code: dedent`
        import * as z from 'zod';
        (z.string()).or(z.boolean());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: dedent`
        import * as z from 'zod';
        z.union([z.string(), z.boolean()]);
      `,
    },
    {
      name: 'a sequence argument keeps its parentheses',
      code: dedent`
        import * as z from 'zod';
        z.string().or((log(), z.number()));
      `,
      errors: [{ messageId: 'useFunction' }],
      output: dedent`
        import * as z from 'zod';
        z.union([z.string(), (log(), z.number())]);
      `,
    },
    {
      name: 'explicit type arguments — no fix',
      code: dedent`
        import * as z from 'zod';
        z.string().or<z.ZodNumber>(z.number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: null,
    },
    {
      name: "zod/v3 also in scope — the fix uses the receiver's own import",
      code: dedent`
        import * as z3 from 'zod/v3';
        import * as z from 'zod';
        z.string().or(z.number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: dedent`
        import * as z3 from 'zod/v3';
        import * as z from 'zod';
        z.union([z.string(), z.number()]);
      `,
    },
    {
      name: 'a computed factory',
      code: dedent`
        import * as z from 'zod';
        z['string']().or(z.number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: dedent`
        import * as z from 'zod';
        z.union([z['string'](), z.number()]);
      `,
    },
    {
      name: 'optional chaining — no fix',
      code: dedent`
        import * as z from 'zod';
        z.string()?.or(z.number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: null,
    },
    {
      name: 'a spread argument — no fix',
      code: dedent`
        import * as z from 'zod';
        z.string().or(...options);
      `,
      errors: [{ messageId: 'useFunction' }],
      output: null,
    },
    {
      name: 'a comment outside the operands — no fix',
      code: dedent`
        import * as z from 'zod';
        z.string()./* keep this */or(z.number());
      `,
      errors: [{ messageId: 'useFunction' }],
      output: null,
    },
  ],
});

ruleTester.run(`${unionIntersectionStyle.name} (method)`, unionIntersectionStyle, {
  valid: [
    {
      name: 'methods',
      code: dedent`
        import * as z from 'zod';
        z.string().or(z.number());
        z.object({ a: z.string() }).and(z.object({ b: z.string() }));
      `,
      options: [{ style: 'method' }],
    },
    {
      name: 'a union with no method spelling',
      code: dedent`
        import * as z from 'zod';
        z.union([z.string(), z.number(), z.boolean()]);
        z.union([z.string()]);
        z.union([z.string(), z.number()], { error: 'Expected a string or a number' });
        z.union(options);
        z.union([...options, z.string()]);
      `,
      options: [{ style: 'method' }],
    },
    {
      name: 'ignores a shadowed namespace',
      code: 'import { z } from "zod"; function f(z) { return z.union([z.string(), z.number()]); }',
      options: [{ style: 'method' }],
    },
  ],
  invalid: [
    {
      name: 'union',
      code: dedent`
        import * as z from 'zod';
        z.union([z.string(), z.number()]);
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod', data: { factory: 'union', method: 'or' } }],
      output: dedent`
        import * as z from 'zod';
        z.string().or(z.number());
      `,
    },
    {
      name: 'intersection',
      code: dedent`
        import * as z from 'zod';
        z.intersection(z.object({ a: z.string() }), z.object({ b: z.string() }));
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod', data: { factory: 'intersection', method: 'and' } }],
      output: dedent`
        import * as z from 'zod';
        z.object({ a: z.string() }).and(z.object({ b: z.string() }));
      `,
    },
    {
      name: 'keeps the methods after',
      code: dedent`
        import * as z from 'zod';
        z.union([z.string(), z.number()]).optional();
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod' }],
      output: dedent`
        import * as z from 'zod';
        z.string().or(z.number()).optional();
      `,
    },
    {
      name: 'named imports',
      code: dedent`
        import { number, string, union } from 'zod';
        union([string(), number()]);
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod' }],
      output: dedent`
        import { number, string, union } from 'zod';
        string().or(number());
      `,
    },
    {
      name: 'a receiver that needs parentheses — no fix',
      code: dedent`
        import * as z from 'zod';
        const a = z.object({});
        z.intersection(a as z.ZodType, c);
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod' }],
      output: null,
    },
    {
      name: 'a receiver that is not provably a zod schema — no fix',
      code: dedent`
        import * as z from 'zod';
        z.intersection(flag ? a : b, c);
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod' }],
      output: null,
    },
    {
      name: 'a zod/mini receiver has no method spelling — no fix',
      code: dedent`
        import * as z from 'zod';
        import * as zm from 'zod/mini';
        z.union([zm.string(), z.number()]);
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod' }],
      output: null,
    },
    {
      name: 'explicit type arguments — no fix',
      code: dedent`
        import * as z from 'zod';
        z.union<[z.ZodString, z.ZodNumber]>([z.string(), z.number()]);
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod' }],
      output: null,
    },
    {
      name: 'a comment outside the operands — no fix',
      code: dedent`
        import * as z from 'zod';
        z.union([z.string(), /* or a number */ z.number()]);
      `,
      options: [{ style: 'method' }],
      errors: [{ messageId: 'useMethod' }],
      output: null,
    },
  ],
});
