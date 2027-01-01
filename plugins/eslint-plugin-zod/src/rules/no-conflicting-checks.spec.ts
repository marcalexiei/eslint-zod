import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noConflictingChecks } from './no-conflicting-checks.js';

const ruleTester = new RuleTester();

ruleTester.run(noConflictingChecks.name, noConflictingChecks, {
  valid: [
    {
      name: 'compatible checks on a coerced schema',
      code: dedent`
        import * as z from 'zod';
        z.coerce.number().min(2).max(5);
        z.coerce.string().min(3).trim().max(2);
      `,
    },
    {
      name: 'IBAN with length bounds matching its own range (15-34 characters)',
      code: dedent`
        import * as z from 'zod';
        z.iban().min(15).max(34);
      `,
    },
    {
      name: 'checks on either side of apply() are not compared',
      code: dedent`
        import * as z from 'zod';
        z.string().min(5).apply((schema) => schema).max(2);
      `,
    },
    {
      name: 'checks on either side of a mutating method see different values',
      code: dedent`
        import * as z from 'zod';
        z.string().min(3).trim().min(1);
        z.string().length(5).trim().length(3);
        z.string().min(3).trim().max(2);
      `,
    },
    {
      name: 'mac with params has no fixed length',
      code: dedent`
        import * as z from 'zod';
        z.mac({ delimiter: '' }).length(12);
      `,
    },
    {
      name: 'a zero divisor is left alone',
      code: dedent`
        import * as z from 'zod';
        z.bigint().multipleOf(0n).multipleOf(2n);
        z.number().multipleOf(0).multipleOf(2);
      `,
    },
    {
      name: 'compatible string bounds',
      code: dedent`
        import * as z from 'zod';
        z.string().min(2).max(10);
      `,
    },
    {
      name: 'compatible array bounds',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).min(1).max(5);
      `,
    },
    {
      name: 'compatible number range',
      code: dedent`
        import * as z from 'zod';
        z.number().gt(0).lt(100);
      `,
    },
    {
      name: 'gte and lte with the same value match exactly that value',
      code: dedent`
        import * as z from 'zod';
        z.number().gte(5).lte(5);
      `,
    },
    {
      name: 'positive even integers',
      code: dedent`
        import * as z from 'zod';
        z.number().int().gt(0).multipleOf(2);
      `,
    },
    {
      name: 'coprime multipleOf values are intentional',
      code: dedent`
        import * as z from 'zod';
        z.number().multipleOf(3).multipleOf(5);
      `,
    },
    {
      name: 'unrelated substrings can both occur',
      code: dedent`
        import * as z from 'zod';
        z.string().includes('foo').includes('bar');
      `,
    },
    {
      name: 'different regex patterns',
      code: dedent`
        import * as z from 'zod';
        const ASCII = /^[ -~]*$/;
        const NON_LATIN = /^\W/;
        z.string().regex(ASCII).regex(NON_LATIN);
      `,
    },
    {
      name: 'two spellings of the same pattern are not resolved',
      code: dedent`
        import * as z from 'zod';
        const ASCII = /^[ -~]*$/;
        z.string().regex(ASCII).regex(/^[ -~]*$/);
      `,
    },
    {
      name: 'regex patterns passed as a spread are not analyzed',
      code: dedent`
        import * as z from 'zod';
        declare const patterns: [RegExp];
        z.string()
          .regex(...patterns)
          .regex(...patterns);
      `,
    },
    {
      name: 'regex without an argument is not analyzed',
      code: dedent`
        import * as z from 'zod';
        z.string().regex().regex();
      `,
    },
    {
      name: 'length bound compatible with content check',
      code: dedent`
        import * as z from 'zod';
        z.string().min(5).includes('@');
      `,
    },
    {
      name: 'non-literal bounds are not analyzed',
      code: dedent`
        import * as z from 'zod';
        declare const n: number;
        z.string().min(n).max(2);
      `,
    },
    {
      name: 'checks after a type-changing method bound another schema',
      code: dedent`
        import * as z from 'zod';
        z.string().min(5).array().max(2);
      `,
    },
    {
      name: 'not a zod import',
      code: dedent`
        import { string } from 'not-zod';
        string().min(4).max(2);
      `,
    },
    {
      name: 'computed-member format factory is not analyzed (no crash)',
      code: dedent`
        import * as z from 'zod';
        z['uuid']();
      `,
    },
    {
      name: 'computed-member literal factory is not analyzed (no crash)',
      code: dedent`
        import * as z from 'zod';
        z['literal']('foo');
      `,
    },
    {
      name: 'uuid narrowed to a specific version is a refinement, not a conflict',
      code: dedent`
        import * as z from 'zod';
        z.string().uuid().uuidv4();
      `,
    },
    {
      name: 'guid narrowed to uuid is a refinement, not a conflict',
      code: dedent`
        import * as z from 'zod';
        z.string().guid().uuid();
      `,
    },
    {
      name: 'impossible cases can be disabled',
      code: dedent`
        import * as z from 'zod';
        z.number().gt(10).lt(5);
      `,
      options: [{ checkImpossibleCases: false }],
    },
    {
      name: 'confusing cases can be disabled',
      code: dedent`
        import * as z from 'zod';
        z.number().gt(0).positive();
      `,
      options: [{ checkConfusingCases: false }],
    },
    {
      name: 'chain methods that are not checks are skipped',
      code: dedent`
        import * as z from 'zod';
        z.string().describe('a description');
      `,
    },
    {
      name: 'checks on either side of a callback that may rewrite the value',
      code: dedent`
        import * as z from 'zod';
        z.number().min(5).check((ctx) => { ctx.value = 1; }).max(3);
      `,
    },
    {
      name: 'string methods called on a parsed value',
      code: dedent`
        import * as z from 'zod';
        z.string().startsWith('a').parse('ab').startsWith('b');
      `,
    },
    {
      name: 'checks on either side of unwrap() are not compared',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).min(5).unwrap().max(2);
      `,
    },
    {
      name: 'a local schema narrowing its binding is not redundant',
      code: dedent`
        import * as z from 'zod';
        const base = z.string().min(3).max(10);
        export const schema = base.min(5).max(8);
      `,
    },
    {
      name: 'a pattern of the same text that names another variable',
      code: dedent`
        import * as z from 'zod';
        const pattern = /a/;
        const base = z.string().regex(pattern);
        export function build(pattern) {
          return base.regex(pattern);
        }
      `,
    },
    {
      name: 'a pattern reassigned or built again since the const binding',
      code: dedent`
        import * as z from 'zod';
        let pattern = /a/;
        const base = z.string().regex(pattern);
        pattern = /b/;
        export const schema = base.regex(pattern);
        const built = z.string().regex(build());
        export const other = built.regex(build());
      `,
    },
  ],
  invalid: [
    {
      name: 'conflicting checks on a coerced schema',
      code: dedent`
        import * as z from 'zod';
        z.coerce.number().min(5).max(2);
        z.coerce.string().min(4).max(2);
      `,
      errors: [
        { messageId: 'impossibleCase', line: 2 },
        { messageId: 'impossibleCase', line: 3 },
      ],
    },
    {
      name: 'a check conflicting with one behind a coerced const binding',
      code: dedent`
        import * as z from 'zod';
        import { coerce } from 'zod';
        const base = coerce.number().min(5);
        export const schema = base.max(3);
      `,
      errors: [
        {
          messageId: 'impossibleCase',
          data: { first: '`min(5)` on `base`', second: '`max(3)`' },
          line: 4,
        },
      ],
    },
    {
      name: 'checks before a type-changing method are still compared',
      code: dedent`
        import * as z from 'zod';
        z.string().min(5).max(2).transform((s) => s.length);
        z.string().min(5).max(2).apply((schema) => schema);
      `,
      errors: [{ messageId: 'impossibleCase' }, { messageId: 'impossibleCase' }],
    },
    {
      name: 'checks before parse() are still compared',
      code: dedent`
        import * as z from 'zod';
        z.string().min(5).max(2).parse('abc');
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'empty number range (gt/lt)',
      code: dedent`
        import * as z from 'zod';
        z.number().gt(10).lt(5);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'empty number range (gte/lte)',
      code: dedent`
        import * as z from 'zod';
        z.number().gte(5).lte(4);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'equal bounds with an exclusive side',
      code: dedent`
        import * as z from 'zod';
        z.number().gt(5).lte(5);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'contradictory sign checks',
      code: dedent`
        import * as z from 'zod';
        z.number().positive().negative();
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'empty bigint range with mixed number/bigint literals (plain JS)',
      code: dedent`
        import * as z from 'zod';
        z.bigint().gt(5n).lte(5);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'sign check contradicting a bound',
      code: dedent`
        import * as z from 'zod';
        z.number().positive().lte(0);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'string length min greater than max',
      code: dedent`
        import * as z from 'zod';
        z.string().min(4).max(2);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'exact length conflicting with min',
      code: dedent`
        import * as z from 'zod';
        z.string().length(3).min(4);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'array length min greater than max',
      code: dedent`
        import * as z from 'zod';
        z.array(z.string()).min(4).max(2);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'two different exact lengths',
      code: dedent`
        import * as z from 'zod';
        z.string().length(2).length(3);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'mutually exclusive string formats',
      code: dedent`
        import * as z from 'zod';
        z.string().uuid().email();
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'mutually exclusive deprecated chained formats',
      code: dedent`
        import * as z from 'zod';
        z.string().ipv4().ipv6();
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'two different uuid versions — neither narrows the other',
      code: dedent`
        import * as z from 'zod';
        z.string().uuidv4().uuidv7();
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'chained format equals its top-level replacement',
      code: dedent`
        import * as z from 'zod';
        z.string().datetime().date();
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'format conflicting with a length bound',
      code: dedent`
        import * as z from 'zod';
        z.string().uuid().max(1);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'deprecated chained format conflicting with a length bound',
      code: dedent`
        import * as z from 'zod';
        z.string().guid().max(1);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'credit card conflicting with a length bound (min 12 characters)',
      code: dedent`
        import * as z from 'zod';
        z.creditCard().max(8);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'credit card conflicting with a lower length bound (max 37 characters)',
      code: dedent`
        import * as z from 'zod';
        z.creditCard().min(40);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'IBAN conflicting with a length bound (min 15 characters)',
      code: dedent`
        import * as z from 'zod';
        z.iban().max(14);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'IBAN conflicting with a lower length bound (max 34 characters)',
      code: dedent`
        import * as z from 'zod';
        z.iban().min(35);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'empty length range on an IBAN',
      code: dedent`
        import * as z from 'zod';
        z.iban().min(30).max(20);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'format conflicting with an exact length',
      code: dedent`
        import * as z from 'zod';
        z.string().uuid().length(5);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'content check conflicting with a length bound',
      code: dedent`
        import * as z from 'zod';
        z.string().includes('xyz').max(2);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'prefix conflicting with an exact length',
      code: dedent`
        import * as z from 'zod';
        z.string().startsWith('abcd').length(2);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'incompatible prefixes',
      code: dedent`
        import * as z from 'zod';
        z.string().startsWith('foo').startsWith('bar');
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'incompatible suffixes',
      code: dedent`
        import * as z from 'zod';
        z.string().endsWith('foo').endsWith('bar');
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'prefix implied by a longer one',
      code: dedent`
        import * as z from 'zod';
        z.string().startsWith('a').startsWith('abc');
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'suffix implied by a longer one',
      code: dedent`
        import * as z from 'zod';
        z.string().endsWith('com').endsWith('.com');
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'substring implied by a longer one',
      code: dedent`
        import * as z from 'zod';
        z.string().includes('a').includes('abc');
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'repeated identical content check',
      code: dedent`
        import * as z from 'zod';
        z.string().includes('a').includes('a');
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'three prefixes report the two weaker ones once each',
      code: dedent`
        import * as z from 'zod';
        z.string().startsWith('a').startsWith('ab').startsWith('abc');
      `,
      errors: [{ messageId: 'redundantCheck' }, { messageId: 'redundantCheck' }],
    },
    {
      name: 'repeated regex with the same pattern identifier',
      code: dedent`
        import * as z from 'zod';
        const ASCII = /^[ -~]*$/;
        z.string().regex(ASCII).regex(ASCII);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'repeated regex with the same pattern literal',
      code: dedent`
        import * as z from 'zod';
        z.string()
          .regex(/^[ -~]*$/)
          .regex(/^[ -~]*$/);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'repeated regex differing only in the error message',
      code: dedent`
        import * as z from 'zod';
        const ASCII = /^[ -~]*$/;
        z.string().regex(ASCII, 'ascii only').regex(ASCII, 'printable only');
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'lowercase combined with uppercase',
      code: dedent`
        import * as z from 'zod';
        z.string().lowercase().uppercase();
      `,
      errors: [{ messageId: 'confusingCombination' }],
    },
    {
      name: 'positive is redundant next to gt(0)',
      code: dedent`
        import * as z from 'zod';
        z.number().gt(0).positive();
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'nonnegative is redundant next to positive',
      code: dedent`
        import * as z from 'zod';
        z.number().positive().nonnegative();
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'weaker lower bound is redundant',
      code: dedent`
        import * as z from 'zod';
        z.number().gt(0).gt(5);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'weaker upper bound is redundant',
      code: dedent`
        import * as z from 'zod';
        z.string().max(10).max(5);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'multipleOf(1) is redundant on an int schema',
      code: dedent`
        import * as z from 'zod';
        z.number().int().multipleOf(1);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'multipleOf implied by a larger multiple',
      code: dedent`
        import * as z from 'zod';
        z.number().multipleOf(2).multipleOf(4);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'several problems in one chain are all reported',
      code: dedent`
        import * as z from 'zod';
        z.string().uuid().email().max(1);
      `,
      errors: [{ messageId: 'impossibleCase' }, { messageId: 'impossibleCase' }],
    },
    {
      name: 'case pair and empty length range in one chain',
      code: dedent`
        import * as z from 'zod';
        z.string().lowercase().uppercase().min(5).max(2);
      `,
      errors: [{ messageId: 'impossibleCase' }, { messageId: 'confusingCombination' }],
    },
    {
      name: 'repeated equal multipleOf values',
      code: dedent`
        import * as z from 'zod';
        z.number().multipleOf(2).multipleOf(2);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'multipleOf implying a later smaller multiple',
      code: dedent`
        import * as z from 'zod';
        z.number().multipleOf(6).multipleOf(3);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'bigint multipleOf implied by a larger multiple',
      code: dedent`
        import * as z from 'zod';
        z.bigint().multipleOf(3n).multipleOf(6n);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'bigint multipleOf implying a later smaller multiple',
      code: dedent`
        import * as z from 'zod';
        z.bigint().multipleOf(6n).multipleOf(3n);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'explicit lower bound against an upper bound implied by a sign check',
      code: dedent`
        import * as z from 'zod';
        z.number().gt(5).negative();
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'exclusive upper bound wins over an equal inclusive one',
      code: dedent`
        import * as z from 'zod';
        z.number().lte(5).lt(5);
      `,
      errors: [{ messageId: 'redundantCheck' }],
    },
    {
      name: 'empty range between negative bounds',
      code: dedent`
        import * as z from 'zod';
        z.number().min(-5).max(-10);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'length that an iso format can never have',
      code: dedent`
        import * as z from 'zod';
        z.iso.date().length(5);
      `,
      errors: [{ messageId: 'impossibleCase' }],
    },
    {
      name: 'a check conflicting with one behind a const binding',
      code: dedent`
        import * as z from 'zod';
        const base = z.string().min(5);
        export const schema = base.max(3);
      `,
      errors: [
        {
          messageId: 'impossibleCase',
          data: { first: '`min(5)` on `base`', second: '`max(3)`' },
          line: 3,
        },
      ],
    },
    {
      name: 'a check implied by one behind a chain of bindings',
      code: dedent`
        import * as z from 'zod';
        const base = z.string().max(3);
        const trimmed = base as z.ZodString;
        export const schema = trimmed.max(10);
      `,
      errors: [
        {
          messageId: 'redundantCheck',
          data: { redundant: '`max(10)`', by: '`max(3)` on `trimmed`' },
          line: 4,
        },
      ],
    },
    {
      name: 'a format behind the binding against a local length',
      code: dedent`
        import * as z from 'zod';
        const id = z.uuid();
        export const schema = id.length(5);
      `,
      errors: [{ messageId: 'impossibleCase', line: 3 }],
    },
    {
      name: 'a pattern already used on a const binding',
      code: dedent`
        import * as z from 'zod';
        const base = z.string().regex(/a/);
        export const schema = base.regex(/a/);
      `,
      errors: [
        {
          messageId: 'redundantCheck',
          data: { redundant: '`regex(/a/)`', by: '`regex(/a/)` on `base`' },
          line: 3,
        },
      ],
    },
    {
      name: 'content checks and multiples behind the binding are reported on the binding only',
      code: dedent`
        import * as z from 'zod';
        const base = z.string().startsWith('a').startsWith('b').includes('c').includes('cd');
        export const schema = base.startsWith('a1');
        const even = z.number().multipleOf(2).multipleOf(4);
        export const positive = even.positive();
      `,
      errors: [
        { messageId: 'impossibleCase', line: 2 },
        { messageId: 'redundantCheck', line: 2 },
        { messageId: 'impossibleCase', line: 3 },
        { messageId: 'redundantCheck', line: 4 },
      ],
    },
    {
      name: 'a finding behind the binding is reported on the binding only',
      code: dedent`
        import * as z from 'zod';
        const base = z.string().min(5).max(3);
        export const schema = base.optional();
      `,
      errors: [{ messageId: 'impossibleCase', line: 2 }],
    },
  ],
});
