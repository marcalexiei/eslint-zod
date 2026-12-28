import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { preferTupleOverArrayLength } from './prefer-tuple-over-array-length.js';

const ruleTester = new RuleTester();

ruleTester.run(preferTupleOverArrayLength.name, preferTupleOverArrayLength, {
  valid: [
    {
      name: 'checks after unwrap() bound another schema',
      code: dedent`
        import * as z from 'zod';
        z.array(z.array(z.string())).unwrap().length(2);
      `,
    },
    {
      name: 'checks after apply() bound another schema',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).apply((schema) => schema).length(2);
      `,
    },
    {
      name: 'length check after a type-changing method bounds the outer array',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).array().min(2);
      `,
    },
    {
      name: 'already a tuple',
      code: dedent`
        import * as z from 'zod';
        z.tuple([z.string(), z.string()])
      `,
    },
    {
      name: 'array without a length constraint',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string())
      `,
    },
    {
      name: 'nonempty is the idiomatic typed variant',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).nonempty()
      `,
    },
    {
      name: 'length constraint on a non-array schema',
      code: dedent`
        import * as z from 'zod';
        z.string().min(2).max(5)
      `,
    },
    {
      name: 'not a zod import',
      code: dedent`
        import { array } from 'not-zod';
        array(string()).length(2)
      `,
    },
    {
      name: 'length check on a schema reached through a property access',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).element.trim().length(2);
      `,
    },
  ],
  invalid: [
    {
      name: 'no fix when a variable holding the array reads its element',
      code: dedent`
        import * as z from 'zod';
        const a = z.array(z.string()).length(2);
        a.element;
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'no fix before unwrap(), which a tuple does not have',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length(2).unwrap();
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'property read from the schema — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length(2).element;
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'length() autofixes to a tuple',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length(2)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string(), z.string()])
      `,
    },
    {
      name: 'length(0) autofixes to an empty tuple',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length(0)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([])
      `,
    },
    {
      name: 'length(0) autofixes an optional element, having no item to leave out',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().optional()).length(0)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([])
      `,
    },
    {
      name: 'preserves trailing chain methods',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length(2).readonly()
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string(), z.string()]).readonly()
      `,
    },
    {
      name: 'namespace import different from z',
      code: dedent`
        import * as zod from 'zod';
        zod.array(zod.string()).length(2)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as zod from 'zod';
        zod.tuple([zod.string(), zod.string()])
      `,
    },
    {
      name: 'nested inside an object schema',
      code: dedent`
        import * as z from 'zod';
        z.object({
          pair: z.array(z.string()).length(2),
        });
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.object({
          pair: z.tuple([z.string(), z.string()]),
        });
      `,
    },
    {
      name: 'min() autofixes to a rest tuple',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).min(2)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string(), z.string()], z.string())
      `,
    },
    {
      name: 'min(1) autofixes to a single-element rest tuple',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).min(1)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string()], z.string())
      `,
    },
    {
      name: 'max() is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).max(5)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'equal min()/max() bounds autofix to a fixed tuple',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).min(2).max(2)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string(), z.string()])
      `,
    },
    {
      name: 'unequal min()/max() bounds is report-only (no tuple equivalent)',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).min(2).max(5)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'non-literal length is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod';
        const n = 2;
        z.array(z.string()).length(n)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'non-literal min is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod';
        const n = 2;
        z.array(z.string()).min(n)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'non-integer literal length is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length(2.5)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'named import is report-only (no autofix)',
      code: dedent`
        import { array, string } from 'zod';
        array(string()).length(2)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'array without an element schema is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod';
        z.array().length(2)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'length without an argument is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length()
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'spread element schema is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod';
        declare const args: [z.ZodString];
        z.array(...args).length(2)
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'parenthesized receiver — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        (z.array(z.string())).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'length check with a custom error — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length(2, 'two');
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'large count — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).length(11);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'comment in the rewritten text — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string())
          // keep
          .length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element registering an id with meta() — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().meta({ id: 'Tag' })).min(1);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element registering an id with meta() through a variable — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().meta(tagMeta)).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'nested schema registered with register() — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.object({ tag: z.string().register(z.globalRegistry, { id: 'Tag' }) })).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element registering a component with openapi() — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().openapi('Tag')).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element with metadata that has no id still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().meta({ description: 'A tag' })).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string().meta({ description: 'A tag' }), z.string().meta({ description: 'A tag' })]);
      `,
    },
    {
      name: 'element registering an id written once still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().meta({ id: 'Tag' })).length(1);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string().meta({ id: 'Tag' })]);
      `,
    },
    {
      name: 'element registered without an id still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().register(z.globalRegistry, { title: 'Tag' })).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string().register(z.globalRegistry, { title: 'Tag' }), z.string().register(z.globalRegistry, { title: 'Tag' })]);
      `,
    },
    {
      name: 'element registering an id with register() and spread arguments — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().register(...registration)).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element built by lazy() — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.lazy(() => z.string().meta({ id: 'Tag' }))).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element with a getter — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.object({ get tag() { return z.string().meta({ id: 'Tag' }); } })).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'lazy() returning a variable still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.lazy(() => Tag)).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.lazy(() => Tag), z.lazy(() => Tag)]);
      `,
    },
    {
      name: 'lazy() getter held in a variable — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        const getTag = () => z.string().meta({ id: 'Tag' });
        z.array(z.lazy(getTag)).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'lazy() getter held in a variable without an id still autofixes',
      code: dedent`
        import * as z from 'zod';
        const getTag = () => Tag;
        z.array(z.lazy(getTag)).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        const getTag = () => Tag;
        z.tuple([z.lazy(getTag), z.lazy(getTag)]);
      `,
    },
    {
      name: 'lazy() getter used twice in the element still autofixes',
      code: dedent`
        import * as z from 'zod';
        const getA = () => A;
        z.array(z.object({ a: z.lazy(getA), b: z.lazy(getA) })).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        const getA = () => A;
        z.tuple([z.object({ a: z.lazy(getA), b: z.lazy(getA) }), z.object({ a: z.lazy(getA), b: z.lazy(getA) })]);
      `,
    },
    {
      name: 'element built by a helper call — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        const makeTag = () => z.string().meta({ id: 'Tag' });
        z.array(makeTag()).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element handed to a function by apply() — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().apply(withTagId)).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element built with new — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.instanceof(new Factory().type)).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'helper call inside a refinement still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().refine((value) => isTag(value))).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string().refine((value) => isTag(value)), z.string().refine((value) => isTag(value))]);
      `,
    },
    {
      name: 'global constructor in the element still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().regex(new RegExp('^a'))).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string().regex(new RegExp('^a')), z.string().regex(new RegExp('^a'))]);
      `,
    },
    {
      name: 'shadowed global constructor — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        import { RegExp } from './patterns';
        z.array(z.string().regex(new RegExp('^a'))).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'global builtin call in the element still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.enum(Object.values(Color))).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.enum(Object.values(Color)), z.enum(Object.values(Color))]);
      `,
    },
    {
      name: 'new Date() without arguments — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.date().min(new Date())).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'new Date() with an argument still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.date().min(new Date('2020-01-01'))).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.date().min(new Date('2020-01-01')), z.date().min(new Date('2020-01-01'))]);
      `,
    },
    {
      name: 'RegExp() called without new still autofixes',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().regex(RegExp('^a'))).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        z.tuple([z.string().regex(RegExp('^a')), z.string().regex(RegExp('^a'))]);
      `,
    },
    {
      name: 'optional element — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string().optional()).min(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'optional element read from an object schema — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        const User = z.object({ nickname: z.string().optional() });
        z.array(User.shape.nickname).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element taking anything — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.unknown()).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'optional element held in a variable — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        const Tag = z.string().optional();
        z.array(Tag).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'variable holding a schema with an id still autofixes',
      code: dedent`
        import * as z from 'zod';
        const Tag = z.string().meta({ id: 'Tag' });
        z.array(Tag.nullable()).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        const Tag = z.string().meta({ id: 'Tag' });
        z.tuple([Tag.nullable(), Tag.nullable()]);
      `,
    },
    {
      name: 'method on an imported schema still autofixes',
      code: dedent`
        import * as z from 'zod';
        import { Tag } from './schemas';
        z.array(Tag.nullable()).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        import { Tag } from './schemas';
        z.tuple([Tag.nullable(), Tag.nullable()]);
      `,
    },
    {
      name: 'check method on an imported schema still autofixes',
      code: dedent`
        import * as z from 'zod';
        import { Tag } from './schemas';
        z.array(Tag.min(1)).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        import { Tag } from './schemas';
        z.tuple([Tag.min(1), Tag.min(1)]);
      `,
    },
    {
      name: 'value-rewriting check on an imported schema still autofixes',
      code: dedent`
        import * as z from 'zod';
        import { Tag } from './schemas';
        z.array(Tag.trim()).length(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod';
        import { Tag } from './schemas';
        z.tuple([Tag.trim(), Tag.trim()]);
      `,
    },
    {
      name: 'length bound after a check that rewrites the array — reported without a fix',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).overwrite((items) => [...new Set(items)]).min(2);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
  ],
});
