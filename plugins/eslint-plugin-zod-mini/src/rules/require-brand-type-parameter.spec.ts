import { createSuggestionCases } from '@eslint-zod/tooling/vitest/rule-tester-cases';
import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { requireBrandTypeParameter } from './require-brand-type-parameter.js';

const { suggest } = createSuggestionCases(requireBrandTypeParameter, {
  messageId: 'missingTypeParameter',
  suggestionMessageId: 'removeBrandFunction',
});

const ruleTester = new RuleTester();

ruleTester.run(requireBrandTypeParameter.name, requireBrandTypeParameter, {
  valid: [
    {
      name: 'brand inferred from a value argument',
      code: dedent`
        import * as z from 'zod/mini'
        z.string().brand('id');
      `,
    },
    {
      name: 'namespace with type parameter',
      code: dedent`
        import * as z from 'zod/mini'
        z.string().brand<"id">();
      `,
    },
    {
      name: 'named import with type parameter',
      code: dedent`
        import { string } from 'zod/mini'
        string().brand<"id">();
      `,
    },
    {
      name: 'named z import with type parameter',
      code: dedent`
        import { z } from 'zod/mini'
        z.string().brand<"id">();
      `,
    },
    {
      name: 'no error on other brand function',
      code: dedent`
        import * as z from 'zod/mini'
        another.brand();
      `,
    },
    {
      name: 'not triggered on zod import',
      code: dedent`
        import * as z from 'zod';
        z.string().brand();
      `,
    },
    {
      name: 'complex chain',
      code: dedent`
        import * as z from 'zod/mini'
        z.string().check(z.minLength(1), z.maxLength(10)).brand<"email">();
      `,
    },
    {
      name: 'a factory imported as brand is not the method',
      code: dedent`
        import { string as brand } from 'zod/mini'
        brand();
      `,
    },
    {
      name: 'brand() called on a parse result',
      code: dedent`
        import * as z from 'zod/mini';
        z.any().parse(input).brand();
        const schema = z.any();
        schema.parse(input).brand();
      `,
    },
  ],
  invalid: [
    suggest(
      'after a property access',
      dedent`
        import * as z from 'zod/mini';
        z.object({ id: z.string() }).shape.id.brand();
      `,
      dedent`
        import * as z from 'zod/mini';
        z.object({ id: z.string() }).shape.id;
      `,
    ),
    suggest(
      'namespace import',
      dedent`
        import * as z from 'zod/mini';
        z.string().brand();
      `,
      dedent`
                import * as z from 'zod/mini';
                z.string();
              `,
    ),
    suggest(
      'named import',
      dedent`
        import { string } from 'zod/mini';
        string().brand();
      `,
      dedent`
                import { string } from 'zod/mini';
                string();
              `,
    ),
    suggest(
      'named z import',
      dedent`
        import { z } from 'zod/mini';
        z.string().brand();
      `,
      dedent`
                import { z } from 'zod/mini';
                z.string();
              `,
    ),
    suggest(
      'zod/v4-mini import',
      dedent`
        import * as z from 'zod/v4-mini';
        z.string().brand();
      `,
      dedent`
                import * as z from 'zod/v4-mini';
                z.string();
              `,
    ),
    suggest(
      'complex chain without type parameter',
      dedent`
        import * as z from 'zod/mini';
        z.string().check(z.minLength(1)).brand()
      `,
      dedent`
                import * as z from 'zod/mini';
                z.string().check(z.minLength(1))
              `,
    ),
    {
      name: 'parenthesized receiver — reported without the suggestion',
      code: dedent`
        import * as z from 'zod/mini';
        (z.string()).brand();
      `,
      errors: [{ messageId: 'missingTypeParameter' }],
    },
    {
      name: 'comment inside the removed call — reported without the suggestion',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().brand(/* keep */);
      `,
      errors: [{ messageId: 'missingTypeParameter' }],
    },
    suggest(
      'on a const binding',
      dedent`
        import * as z from 'zod/mini';
        const base = z.string();
        export const schema = base.check(z.minLength(1)).brand();
      `,
      dedent`
        import * as z from 'zod/mini';
        const base = z.string();
        export const schema = base.check(z.minLength(1));
      `,
    ),
  ],
});
