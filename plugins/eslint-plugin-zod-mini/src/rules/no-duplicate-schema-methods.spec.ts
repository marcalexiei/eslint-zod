import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noDuplicateSchemaMethods } from './no-duplicate-schema-methods.js';

const ruleTester = new RuleTester();

ruleTester.run(noDuplicateSchemaMethods.name, noDuplicateSchemaMethods, {
  valid: [
    {
      name: 'describe() across meta() with a variable, which can gain a description',
      code: dedent`
        import * as z from 'zod/mini';
        const m = { title: 't' };
        m.description = 'b';
        z.string().check(z.describe('a'), z.meta(m), z.describe('a'));
      `,
    },
    {
      name: 'apply() starts a new segment',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().clone().apply((schema) => schema).clone();
      `,
    },
    {
      name: 'string methods called on a parsed value',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.trim()).parse(' a ').trim();
        z.string().check(z.toLowerCase()).parse('A').toLowerCase();
        z.string().check(z.normalize()).parse('a').normalize();
      `,
    },
    {
      name: 'string methods called on a property of a parsed value',
      code: dedent`
        import * as z from 'zod/mini';
        z.object({ a: z.string() }).parse(x).a.trim().trim();
        z.object({ a: z.string() }).safeParse(x).data?.a.trim().trim();
      `,
    },
    {
      name: 'check arguments - describe() restoring what a custom check may have replaced',
      code: dedent`
        import * as z from 'zod/mini';
        const custom = z.meta({ description: 'x' });
        z.string().check(z.describe('a'), custom, z.describe('a'));
      `,
    },
    {
      name: 'with() is the alias of check()',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().with(z.minLength(1)).with(z.maxLength(10));
      `,
    },
    {
      name: 'namespace - no duplicate methods',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().brand('MyBrand');
      `,
    },
    {
      name: 'named - no duplicate methods',
      code: dedent`
        import { string } from 'zod/mini';
        string().brand('MyBrand');
      `,
    },
    {
      name: 'namespace - check called multiple times (only its arguments are compared)',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.minLength(1)).check(z.maxLength(10));
      `,
    },
    {
      name: 'namespace - register called multiple times (excluded)',
      code: dedent`
        import * as z from 'zod/mini';
        const registryA = z.registry();
        const registryB = z.registry();
        z.string().register(registryA).register(registryB);
      `,
    },
    {
      name: 'check arguments - each compared check once',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.trim(), z.toLowerCase()).check(z.describe('d'));
      `,
    },
    {
      name: 'check arguments - normalize with different identifiers',
      code: dedent`
        import * as z from 'zod/mini';
        const a = 'NFC';
        const b = 'NFD';
        z.string().check(z.normalize(a), z.normalize(b));
      `,
    },
    {
      name: 'check arguments - other checks are not compared',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.regex(/a/), z.regex(/a/), z.refine(() => true), z.refine(() => true));
        z.string().check(z.meta({ a: 1 }), z.meta({ b: 2 }));
        z.number().check(z.multipleOf(2), z.multipleOf(3));
      `,
    },
    {
      name: 'check arguments - bounds are left to no-conflicting-checks',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.minLength(1), z.minLength(1));
      `,
    },
    {
      name: 'check arguments - separate schemas are compared separately',
      code: dedent`
        import * as z from 'zod/mini';
        z.object({
          a: z.string().check(z.trim()),
          b: z.string().check(z.trim()),
        });
        z.pipe(z.string().check(z.trim()), z.string().check(z.trim()));
      `,
    },
    {
      name: 'check arguments - overwrite between repeats rewrites the value',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.trim(), z.overwrite((s) => \` \${s}\`), z.trim());
      `,
    },
    {
      name: 'check arguments - custom check between repeats may rewrite the value',
      code: dedent`
        import * as z from 'zod/mini';
        declare const padCheck: z.core.$ZodCheck<string>;
        z.string().check(z.trim()).check(padCheck).check(z.trim());
      `,
    },
    {
      name: 'check arguments - callback check between repeats may rewrite the value',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.toLowerCase(), z.superRefine(() => {}), z.toLowerCase());
      `,
    },
    {
      name: 'check arguments - opposite case between repeats',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.toUpperCase(), z.toLowerCase(), z.toUpperCase());
      `,
    },
    {
      name: 'check arguments - other normalize form between repeats',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.normalize('NFD'), z.normalize('NFC'), z.normalize('NFD'));
      `,
    },
    {
      name: 'check arguments - unknown normalize form between repeats',
      code: dedent`
        import * as z from 'zod/mini';
        declare const form: () => 'NFC';
        z.string().check(z.normalize('NFD'), z.normalize(form()), z.normalize('NFD'));
      `,
    },
    {
      name: 'check arguments - normalize forms that are not constants are not compared',
      code: dedent`
        import * as z from 'zod/mini';
        declare const nextForm: () => 'NFC' | 'NFD';
        declare const forms: ['NFC'];
        z.string().check(z.normalize(nextForm()), z.normalize(nextForm()));
        z.string().check(z.normalize(...forms), z.normalize(...forms));
      `,
    },
    {
      name: 'check arguments - a case change or normalize() between repeats may undo the others',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.normalize(), z.toUpperCase(), z.normalize());
        z.string().check(z.trim(), z.normalize('NFKC'), z.trim());
        z.string().check(z.toLowerCase(), z.normalize('NFKD'), z.toLowerCase());
      `,
    },
    {
      name: 'check arguments - apply() may return another schema',
      code: dedent`
        import * as z from 'zod/mini';
        z.string()
          .check(z.trim())
          .apply((schema) => z.pipe(schema, z.string()))
          .check(z.trim());
      `,
    },
    {
      name: 'non-zod code is not flagged',
      code: dedent`
        const obj = { brand: () => obj };
        obj.brand().brand();
      `,
    },
    {
      name: 'brand() accumulates',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().brand('A').brand('B');
      `,
    },
    {
      name: 'check arguments - describe() restoring what meta() or register() replaced',
      code: dedent`
        import * as z from 'zod/mini';
        declare const extra: { description?: string };
        z.string().check(z.describe('a'), z.meta({ description: 'b' }), z.describe('a'));
        z.string().check(z.describe('a'), z.meta({ ...extra }), z.describe('a'));
        z.string().check(z.describe('a'), z.meta(extra), z.describe('a'));
        z.string()
          .check(z.describe('a'))
          .register(z.globalRegistry, { description: 'b' })
          .check(z.describe('a'));
      `,
    },
    {
      name: 'different methods on either side of a const binding',
      code: dedent`
        import * as z from 'zod/mini';
        const base = z.string().check(z.trim());
        export const schema = base.check(z.minLength(1));
      `,
    },
    {
      name: 'check arguments - redescribing a const binding',
      code: dedent`
        import * as z from 'zod/mini';
        const base = z.string().check(z.describe('a'));
        export const schema = base.check(z.describe('b'));
      `,
    },
    {
      name: 'a binding that is reassigned is not followed',
      code: dedent`
        import * as z from 'zod/mini';
        let base = z.string().check(z.trim());
        base = z.string();
        export const schema = base.check(z.trim());
      `,
    },
    {
      name: 'a clone of a cloned const binding',
      code: dedent`
        import * as z from 'zod/mini';
        const copy = z.string().clone();
        export const schema = copy.clone();
      `,
    },
  ],
  invalid: [
    {
      name: 'check arguments - trim() repeated across a case change',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.trim(), z.toLowerCase(), z.trim());
        z.string().check(z.trim(), z.toUpperCase(), z.trim());
      `,
      errors: [
        { messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } },
        { messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } },
      ],
    },
    {
      name: 'check arguments - describe() across meta() that leaves the description alone',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.describe('a'), z.meta({ title: 'b' }), z.describe('c'));
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'describe' } }],
    },
    {
      name: 'clone() repeated across a value change',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().clone().check(z.trim()).clone();
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'clone' } }],
    },
    {
      name: 'a repeat on a schema read from a property is still reported',
      code: dedent`
        import * as z from 'zod/mini';
        z.object({ a: z.string() }).shape.a.check(z.trim(), z.trim());
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } }],
    },
    {
      name: 'a repeat before parse() is still reported',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.trim(), z.trim()).parse(' a ');
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } }],
    },
    {
      name: 'a repeat before apply() is still reported',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().clone().clone().apply((schema) => schema);
        z.string().check(z.trim(), z.trim()).apply((schema) => schema);
      `,
      errors: [
        { messageId: 'noDuplicateSchemaMethod', data: { method: 'clone' } },
        { messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } },
      ],
    },
    {
      name: 'check arguments - normalize form read from a constant',
      code: dedent`
        import * as z from 'zod/mini';
        const form = 'NFC';
        z.string().check(z.normalize(form), z.normalize());
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'normalize' } }],
    },
    {
      name: 'check arguments - overwrite does not reset describe',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.describe('a'), z.overwrite((s) => s), z.describe('b'));
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'describe' } }],
    },
    {
      name: 'check arguments - trim does not undo the others',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.toUpperCase(), z.trim(), z.toUpperCase());
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'toUpperCase' } }],
    },
    {
      name: 'check arguments - refine does not rewrite the value',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.trim(), z.refine(() => true), z.trim());
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } }],
    },
    {
      name: 'check arguments - trim repeated in one check',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.trim(), z.describe('a'), z.trim());
      `,
      errors: [
        {
          messageId: 'noDuplicateSchemaMethod',
          data: { method: 'trim' },
          line: 2,
          column: 45,
          endColumn: 53,
        },
      ],
    },
    {
      name: 'check arguments - trim repeated across two checks',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.trim()).check(z.trim());
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } }],
    },
    {
      name: 'check arguments - with() is the alias of check()',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().with(z.toUpperCase()).check(z.toUpperCase());
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'toUpperCase' } }],
    },
    {
      name: 'check arguments - toLowerCase repeated three times',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.toLowerCase(), z.toLowerCase(), z.toLowerCase());
      `,
      errors: [
        { messageId: 'noDuplicateSchemaMethod', data: { method: 'toLowerCase' } },
        { messageId: 'noDuplicateSchemaMethod', data: { method: 'toLowerCase' } },
      ],
    },
    {
      name: 'check arguments - describe repeated',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.describe('a')).check(z.describe('b'));
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'describe' } }],
    },
    {
      name: 'check arguments - normalize with the same form',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.normalize('NFD'), z.normalize('NFD'));
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'normalize' } }],
    },
    {
      name: 'check arguments - normalize() defaults to NFC',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.normalize(), z.normalize('NFC'));
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'normalize' } }],
    },
    {
      name: 'check arguments - normalize form with a type assertion',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.normalize('NFD' as const), z.normalize('NFD'));
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'normalize' } }],
    },
    {
      name: 'check arguments - named imports',
      code: dedent`
        import { string, trim } from 'zod/mini';
        string().check(trim(), trim());
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } }],
    },
    {
      name: 'check arguments - inside a wrapper',
      code: dedent`
        import * as z from 'zod/mini';
        z.optional(z.string().check(z.trim(), z.trim()));
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' } }],
    },
    {
      name: 'namespace - clone called twice',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().clone().clone();
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'clone' } }],
    },
    {
      name: 'named - clone called twice',
      code: dedent`
        import { string } from 'zod/mini';
        string().clone().clone();
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'clone' } }],
    },
    {
      name: 'named z - clone called twice',
      code: dedent`
        import { z } from 'zod/mini';
        z.string().clone().clone();
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'clone' } }],
    },
    {
      name: 'check arguments - a check already applied on a const binding',
      code: dedent`
        import * as z from 'zod/mini';
        const trimmed = z.string().check(z.trim());
        export const schema = trimmed.check(z.trim());
      `,
      errors: [
        {
          messageId: 'noDuplicateSchemaMethodOnBinding',
          data: { method: 'trim', binding: 'trimmed' },
          line: 3,
        },
      ],
    },
    {
      name: 'a repeat within the chain written at a const binding',
      code: dedent`
        import * as z from 'zod/mini';
        const base = z.string();
        export const schema = base.clone().clone();
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'clone' }, line: 3 }],
    },
    {
      name: 'a repeat behind the binding stays on the binding',
      code: dedent`
        import * as z from 'zod/mini';
        const base = z.string().check(z.trim(), z.trim());
        export const schema = base.check(z.minLength(1));
      `,
      errors: [{ messageId: 'noDuplicateSchemaMethod', data: { method: 'trim' }, line: 2 }],
    },
    {
      name: 'a const binding sharing its name with its type',
      code: dedent`
        import * as z from 'zod/mini';
        export const Name = z.string().check(z.trim());
        export type Name = z.infer<typeof Name>;
        export const schema = Name.check(z.trim());
      `,
      errors: [
        {
          messageId: 'noDuplicateSchemaMethodOnBinding',
          data: { method: 'trim', binding: 'Name' },
        },
      ],
    },
  ],
});
