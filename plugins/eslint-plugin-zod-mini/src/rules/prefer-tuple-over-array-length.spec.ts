import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { preferTupleOverArrayLength } from './prefer-tuple-over-array-length.js';

const ruleTester = new RuleTester();

ruleTester.run(preferTupleOverArrayLength.name, preferTupleOverArrayLength, {
  valid: [
    {
      name: 'checks after apply() bound another schema',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).apply((schema) => schema).check(z.length(2));
      `,
    },
    {
      name: 'already a tuple',
      code: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string(), z.string()])
      `,
    },
    {
      name: 'array without a length constraint',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string())
      `,
    },
    {
      name: 'check without a length constraint',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.refine(() => true))
      `,
    },
    {
      name: 'length constraint on a non-array schema',
      code: dedent`
        import * as z from 'zod/mini';
        z.string().check(z.minLength(2))
      `,
    },
    {
      name: 'not a zod import',
      code: dedent`
        import { array } from 'not-zod';
        array(string()).check(length(2))
      `,
    },
    {
      name: 'length check on a schema reached through a property access',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).def.element.check(z.trim()).check(z.length(2));
      `,
    },
  ],
  invalid: [
    {
      name: 'no fix before apply(), whose callback can read the array',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(2)).apply((s) => s);
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'property read from the schema — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(2)).def.element;
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'check(z.length()) autofixes to a tuple',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(2))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string(), z.string()])
      `,
    },
    {
      name: 'length(0) autofixes to an empty tuple',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(0))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([])
      `,
    },
    {
      name: 'length(0) autofixes an optional element, having no item to leave out',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.optional(z.string())).check(z.length(0))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([])
      `,
    },
    {
      name: 'preserves trailing chain methods',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(2)).brand('Pair')
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string(), z.string()]).brand('Pair')
      `,
    },
    {
      name: 'namespace import different from z',
      code: dedent`
        import * as zod from 'zod/mini';
        zod.array(zod.string()).check(zod.length(2))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as zod from 'zod/mini';
        zod.tuple([zod.string(), zod.string()])
      `,
    },
    {
      name: 'nested inside an object schema',
      code: dedent`
        import * as z from 'zod/mini';
        z.object({
          pair: z.array(z.string()).check(z.length(2)),
        });
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.object({
          pair: z.tuple([z.string(), z.string()]),
        });
      `,
    },
    {
      name: 'minLength() autofixes to a rest tuple',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.minLength(2))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string(), z.string()], z.string())
      `,
    },
    {
      name: 'maxLength() is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.maxLength(5))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'sibling checks are report-only (no autofix)',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.minLength(1), z.length(2))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'equal minLength()/maxLength() bounds in one check autofix to a fixed tuple',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.minLength(2), z.maxLength(2))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string(), z.string()])
      `,
    },
    {
      name: 'equal minLength()/maxLength() bounds across checks autofix to a fixed tuple',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.minLength(2)).check(z.maxLength(2))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string(), z.string()])
      `,
    },
    {
      name: 'unequal minLength()/maxLength() bounds across checks is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.minLength(2)).check(z.maxLength(5))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'non-literal length is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod/mini';
        const n = 2;
        z.array(z.string()).check(z.length(n))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'non-literal minLength is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod/mini';
        const n = 2;
        z.array(z.string()).check(z.minLength(n))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'non-integer literal length is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(2.5))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'named import is report-only (no autofix)',
      code: dedent`
        import { array, string, length } from 'zod/mini';
        array(string()).check(length(2))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'array without an element schema is report-only (no autofix)',
      code: dedent`
        import * as z from 'zod/mini';
        z.array().check(z.length(2))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'removing the length check would orphan a sibling check (no autofix)',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(2), z.refine((value) => value.length > 0))
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'parenthesized receiver — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        (z.array(z.string())).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'length check with a custom error — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(2, 'two'));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'large count — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.length(11));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element registering an id with z.meta() — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().check(z.meta({ id: 'Tag' }))).check(z.minLength(1));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element registering an id with an aliased meta() — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        import { meta as m } from 'zod/mini';
        z.array(z.string().check(m({ id: 'Tag' }))).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'nested schema registered with register() — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.object({ tag: z.string().register(z.globalRegistry, { id: 'Tag' }) })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element with metadata that has no id still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().check(z.meta({ description: 'A tag' }))).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string().check(z.meta({ description: 'A tag' })), z.string().check(z.meta({ description: 'A tag' }))]);
      `,
    },
    {
      name: 'element registering an id written once still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().check(z.meta({ id: 'Tag' }))).check(z.minLength(0));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([], z.string().check(z.meta({ id: 'Tag' })));
      `,
    },
    {
      name: 'element registered without an id still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().register(z.globalRegistry, { title: 'Tag' })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string().register(z.globalRegistry, { title: 'Tag' }), z.string().register(z.globalRegistry, { title: 'Tag' })]);
      `,
    },
    {
      name: 'element registering an id with z.meta() through a variable — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().check(z.meta(tagMeta))).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element registering an id with register() and spread arguments — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().register(...registration)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element built by lazy() — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.lazy(() => z.string().check(z.meta({ id: 'Tag' })))).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element with a getter — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.object({ get tag() { return z.string().check(z.meta({ id: 'Tag' })); } })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'lazy() getter held in a variable — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const getTag = () => z.string().check(z.meta({ id: 'Tag' }));
        z.array(z.lazy(getTag)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'lazy() getter returning a variable still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.lazy(() => Tag)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.lazy(() => Tag), z.lazy(() => Tag)]);
      `,
    },
    {
      name: 'lazy() getter used twice in the element still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        const getA = () => A;
        z.array(z.object({ a: z.lazy(getA), b: z.lazy(getA) })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        const getA = () => A;
        z.tuple([z.object({ a: z.lazy(getA), b: z.lazy(getA) }), z.object({ a: z.lazy(getA), b: z.lazy(getA) })]);
      `,
    },
    {
      name: 'check held in a variable registering an id — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const tagMeta = z.meta({ id: 'Tag' });
        z.array(z.string().check(tagMeta)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'spread checks — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().check(...checks)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'check held in a variable without an id still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        const nonEmpty = z.minLength(1);
        z.array(z.string().check(nonEmpty)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        const nonEmpty = z.minLength(1);
        z.tuple([z.string().check(nonEmpty), z.string().check(nonEmpty)]);
      `,
    },
    {
      name: 'check held in a variable used twice still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        const nonEmpty = z.minLength(1);
        z.array(z.object({ a: z.string().check(nonEmpty), b: z.string().check(nonEmpty) })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        const nonEmpty = z.minLength(1);
        z.tuple([z.object({ a: z.string().check(nonEmpty), b: z.string().check(nonEmpty) }), z.object({ a: z.string().check(nonEmpty), b: z.string().check(nonEmpty) })]);
      `,
    },
    {
      name: 'check read from an object — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const checks = { tag: z.meta({ id: 'Tag' }) };
        z.array(z.string().check(checks.tag)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'check held in a variable behind a type assertion — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const tagMeta = z.meta({ id: 'Tag' });
        z.array(z.string().check(tagMeta as never)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'check held in a variable through an alias — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const tagMeta = z.meta({ id: 'Tag' });
        const alias = tagMeta;
        z.array(z.string().check(alias)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element built by a helper call — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const makeTag = () => z.string().check(z.meta({ id: 'Tag' }));
        z.array(makeTag()).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element handed to a function by apply() — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().apply(withTagId)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'helper call inside a refinement still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().check(z.refine((value) => isTag(value)))).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string().check(z.refine((value) => isTag(value))), z.string().check(z.refine((value) => isTag(value)))]);
      `,
    },
    {
      name: 'global constructor in the element still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string().check(z.regex(new RegExp('^a')))).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.string().check(z.regex(new RegExp('^a'))), z.string().check(z.regex(new RegExp('^a')))]);
      `,
    },
    {
      name: 'shadowed global constructor — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        import { RegExp } from './patterns';
        z.array(z.string().check(z.regex(new RegExp('^a')))).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'global builtin call in the element still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.enum(Object.values(Color))).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        z.tuple([z.enum(Object.values(Color)), z.enum(Object.values(Color))]);
      `,
    },
    {
      name: 'optional element — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.optional(z.string())).check(z.minLength(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'optional element read from an object schema — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const User = z.object({ nickname: z.optional(z.string()) });
        z.array(User.shape.nickname).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'element taking anything — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.unknown()).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'variable holding a schema with an id still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        const Tag = z.string().check(z.meta({ id: 'Tag' }));
        z.array(z.nullable(Tag)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        const Tag = z.string().check(z.meta({ id: 'Tag' }));
        z.tuple([z.nullable(Tag), z.nullable(Tag)]);
      `,
    },
    {
      name: 'extend() of a schema registering an id — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const Tag = z.object({}).check(z.meta({ id: 'Tag' }));
        z.array(z.extend(Tag, { b: z.string() })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'extend() of an imported schema — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        import { Tag } from './schemas';
        z.array(z.extend(Tag, { b: z.string() })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'extend() of a schema without an id still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        const Tag = z.object({ a: z.string() });
        z.array(z.extend(Tag, { b: z.string() })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        const Tag = z.object({ a: z.string() });
        z.tuple([z.extend(Tag, { b: z.string() }), z.extend(Tag, { b: z.string() })]);
      `,
    },
    {
      name: 'wrapper of an imported schema still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        import { Tag } from './schemas';
        z.array(z.nullable(Tag)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        import { Tag } from './schemas';
        z.tuple([z.nullable(Tag), z.nullable(Tag)]);
      `,
    },
    {
      name: 'merge() with a second schema registering an id — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        const A = z.object({ a: z.string() });
        const B = z.object({ b: z.string() }).check(z.meta({ id: 'B' }));
        z.array(z.merge(A, B)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'merge() with an imported second schema — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        import { B } from './schemas';
        const A = z.object({ a: z.string() });
        z.array(z.merge(A, B)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
    {
      name: 'merge() of schemas without an id still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        const A = z.object({ a: z.string() });
        const B = z.object({ b: z.string() });
        z.array(z.merge(A, B)).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        const A = z.object({ a: z.string() });
        const B = z.object({ b: z.string() });
        z.tuple([z.merge(A, B), z.merge(A, B)]);
      `,
    },
    {
      name: 'pick() of an imported schema still autofixes',
      code: dedent`
        import * as z from 'zod/mini';
        import { User } from './schemas';
        z.array(z.pick(User, { a: true })).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: dedent`
        import * as z from 'zod/mini';
        import { User } from './schemas';
        z.tuple([z.pick(User, { a: true }), z.pick(User, { a: true })]);
      `,
    },
    {
      name: 'length check after a check that rewrites the array — reported without a fix',
      code: dedent`
        import * as z from 'zod/mini';
        z.array(z.string()).check(z.overwrite((items) => [...new Set(items)])).check(z.length(2));
      `,
      errors: [{ messageId: 'preferTuple' }],
      output: null,
    },
  ],
});
