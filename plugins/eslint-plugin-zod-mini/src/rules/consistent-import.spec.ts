import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';
import { describe, expect, it } from 'vitest';

import { consistentImport } from './consistent-import.js';

const ruleTester = new RuleTester();

ruleTester.run(`${consistentImport.name} namespace`, consistentImport, {
  valid: [
    {
      name: 'side-effect import',
      code: 'import "zod/mini";',
    },
    {
      name: 'namespace import',
      code: 'import * as z from "zod/mini";',
    },
    {
      name: 'aliased namespace import',
      code: 'import * as myZod from "zod/mini";',
    },
    {
      name: 'type namespace import',
      code: 'import type * as myZod from "zod/mini";',
    },
    {
      name: 'unrelated imports',
      code: 'import { useState } from "react";',
    },
    {
      name: 'zod/v4-mini namespace import',
      code: 'import * as z from "zod/v4-mini";',
    },
    {
      name: 'not triggered on zod import',
      code: 'import { z } from "zod";',
    },
    {
      name: 'configured sources are left alone',
      code: 'import { z } from "~/lib/schemas"; import { string } from "~/lib/zod-mini";',
      settings: {
        'zod-mini': { importSources: ['~/lib/zod-mini', { source: '~/lib/schemas', export: 'z' }] },
      },
    },
  ],

  invalid: [
    {
      name: 'import inside a declare module block',
      code: dedent`
        declare module "my-lib" {
          import { ZodMiniType } from "zod/mini";
          export type Schema = ZodMiniType;
        }
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'namespace' }, line: 2 },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 3 },
      ],
      output: dedent`
        declare module "my-lib" {
          import * as z from "zod/mini";
          export type Schema = z.ZodMiniType;
        }
      `,
    },
    {
      name: 'fallback alias skips a name already declared',
      code: dedent`
        import { string } from "zod/mini";
        const z = 1;
        export const value = [string, z];
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'namespace' } },
        { messageId: 'convertUsage', data: { syntax: 'namespace' } },
      ],
      output: dedent`
        import * as z1 from "zod/mini";
        const z = 1;
        export const value = [z1.string, z];
      `,
    },
    {
      name: 'alias shadowed where a usage is — no fix',
      code: dedent`
        import * as z from "zod/mini";
        import { string } from "zod/mini";
        export function get(z: number) {
          return string;
        }
      `,
      errors: [
        { messageId: 'removeDuplicate', line: 2 },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 4 },
      ],
      output: null,
    },
    {
      name: 'comment inside the import — no fix',
      code: dedent`
        import { /* keep */ string } from "zod/mini";
        export const value = string;
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'namespace' } },
        { messageId: 'convertUsage', data: { syntax: 'namespace' } },
      ],
      output: null,
    },
    {
      name: 'fallback alias skips the alias of another source',
      code: dedent`
        import * as z from "zod/mini";
        import { number } from "zod/v4-mini";
        export const value = number();
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'namespace' }, line: 2 },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 3 },
      ],
      output: dedent`
        import * as z from "zod/mini";
        import * as z1 from "zod/v4-mini";
        export const value = z1.number();
      `,
    },
    {
      name: 'aliased named import — qualified by its export name',
      code: dedent`
        import { string as alias } from "zod/mini";
        export const value = alias;
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'namespace' } },
        { messageId: 'convertUsage', data: { syntax: 'namespace' } },
      ],
      output: dedent`
        import * as z from "zod/mini";
        export const value = z.string;
      `,
    },
    {
      name: 'type-only namespace import followed by a value import',
      code: dedent`
        import type * as z from "zod/mini";
        import { string } from "zod/mini";
        export const value = string;
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'namespace' }, line: 1 },
        { messageId: 'removeDuplicate', line: 2 },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 3 },
      ],
      output: dedent`
        import * as z from "zod/mini";

        export const value = z.string;
      `,
    },
    {
      name: 'second namespace import in a shorthand property',
      code: dedent`
        import * as z from "zod/mini";
        import * as y from "zod/mini";
        export const o = { y };
      `,
      errors: [
        { messageId: 'removeDuplicate', line: 2 },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 3 },
      ],
      output: dedent`
        import * as z from "zod/mini";

        export const o = { y: z };
      `,
    },
    {
      name: 'second namespace import in an export specifier',
      code: dedent`
        import * as z from "zod/mini";
        import * as y from "zod/mini";
        export { y };
      `,
      errors: [
        { messageId: 'removeDuplicate', line: 2 },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 3 },
      ],
      output: dedent`
        import * as z from "zod/mini";

        export { z as y };
      `,
    },
    {
      name: 'named import in a shorthand property',
      code: dedent`
        import { string } from "zod/mini";
        export const o = { string };
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'namespace' } },
        { messageId: 'convertUsage', data: { syntax: 'namespace' } },
      ],
      output: dedent`
        import * as z from "zod/mini";
        export const o = { string: z.string };
      `,
    },
    {
      name: 'named import re-exported — no fix, it cannot export a qualified name',
      code: dedent`
        import { string } from "zod/mini";
        export { string };
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'namespace' } },
        { messageId: 'convertUsage', data: { syntax: 'namespace' } },
      ],
      output: null,
    },
    {
      name: 'duplicate import re-exported — no fix, it cannot export a qualified name',
      code: dedent`
        import * as z from "zod/mini";
        import { string } from "zod/mini";
        export { string };
      `,
      errors: [
        { messageId: 'removeDuplicate', line: 2 },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 3 },
      ],
      output: null,
    },
    {
      name: 'two namespace imports',
      code: dedent`
        import * as z from "zod/mini";
        import * as y from "zod/mini";
        const aSchema = y.string();
      `,
      errors: [
        { messageId: 'removeDuplicate', line: 2 },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 3 },
      ],
      output: dedent`
        import * as z from "zod/mini";

        const aSchema = z.string();
      `,
    },
    {
      name: 'named import',
      code: dedent`
        import { z } from "zod/mini";
        const userSchema = z.string();
      `,
      errors: [{ messageId: 'changeImportSyntax', data: { syntax: 'namespace' } }],
      output: dedent`
        import * as z from "zod/mini";
        const userSchema = z.string();
      `,
    },
    {
      name: 'default import',
      code: 'import z from "zod/mini";',
      errors: [{ messageId: 'changeImportSyntax', data: { syntax: 'namespace' } }],
      output: 'import * as z from "zod/mini";',
    },
    {
      name: 'multiple named imports',
      code: 'import { object, string } from "zod/mini";',
      errors: [{ messageId: 'changeImportSyntax', data: { syntax: 'namespace' } }],
      output: 'import * as z from "zod/mini";',
    },
    {
      name: 'named type import',
      code: 'import type { z } from "zod/mini";',
      errors: [{ messageId: 'changeImportSyntax', data: { syntax: 'namespace' } }],
      output: 'import type * as z from "zod/mini";',
    },
    {
      name: 'zod/v4-mini default import',
      code: 'import z from "zod/v4-mini";',
      errors: [{ messageId: 'changeImportSyntax', data: { syntax: 'namespace' } }],
      output: 'import * as z from "zod/v4-mini";',
    },
    {
      name: 'named imports with type',
      code: dedent`
        import { z } from "zod/mini";
        import type { ZodMiniType } from "zod/mini";
        const userSchema: ZodMiniType = z.string();
      `,
      errors: [
        {
          messageId: 'changeImportSyntax',
          data: { syntax: 'namespace' },
          line: 1,
        },
        {
          messageId: 'removeDuplicate',
          data: { syntax: 'namespace' },
          line: 2,
        },
        { messageId: 'convertUsage', data: { syntax: 'namespace' }, line: 3 },
      ],
      output: dedent`
        import * as z from "zod/mini";

        const userSchema: z.ZodMiniType = z.string();
      `,
    },
    {
      name: 'keeps name from named z import',
      code: dedent`
        import { z as myZod } from "zod/mini";
        const userSchema = myZod.string();
      `,
      errors: [{ messageId: 'changeImportSyntax', line: 1 }],
      output: dedent`
        import * as myZod from "zod/mini";
        const userSchema = myZod.string();
      `,
    },
    {
      name: 'two named imports from same module',
      code: dedent`
        import { array, boolean } from 'zod/mini';
        const userSchema = array(boolean())
      `,
      errors: [
        { messageId: 'changeImportSyntax', line: 1 },
        { messageId: 'convertUsage', line: 2 },
        { messageId: 'convertUsage', line: 2 },
      ],
      output: dedent`
        import * as z from 'zod/mini';
        const userSchema = z.array(z.boolean())
      `,
    },
  ],
});

ruleTester.run(`${consistentImport.name} named`, consistentImport, {
  valid: [
    {
      name: 'valid named import',
      options: [{ syntax: 'named' }],
      code: dedent`
        import { z } from 'zod/mini';
        const userSchema = z.string();
      `,
    },
    {
      name: 'unrelated imports',
      code: 'import { useState } from "react";',
    },
  ],
  invalid: [
    {
      name: 'default import',
      options: [{ syntax: 'named' }],
      code: dedent`
        import z from 'zod/mini';
        const userSchema = z.string();
      `,
      errors: [{ messageId: 'changeImportSyntax', data: { syntax: 'named' } }],
      output: dedent`
        import { z } from 'zod/mini';
        const userSchema = z.string();
      `,
    },
    {
      name: 'namespace import',
      options: [{ syntax: 'named' }],
      code: dedent`
        import * as z from 'zod/mini';
        const userSchema = z.string();
      `,
      errors: [{ messageId: 'changeImportSyntax', data: { syntax: 'named' } }],
      output: dedent`
        import { z } from 'zod/mini';
        const userSchema = z.string();
      `,
    },
    {
      name: 'individual named imports converted to z',
      options: [{ syntax: 'named' }],
      code: dedent`
        import { string } from 'zod/mini';
        const userSchema = string();
      `,
      errors: [
        { messageId: 'changeImportSyntax', data: { syntax: 'named' } },
        { messageId: 'convertUsage', data: { syntax: 'named' } },
      ],
      output: dedent`
        import { z } from 'zod/mini';
        const userSchema = z.string();
      `,
    },
  ],
});

describe(`${consistentImport.name} options`, () => {
  it('offers only the syntaxes this plugin supports', () => {
    expect(consistentImport.meta.schema).toMatchObject([
      { properties: { syntax: { enum: ['namespace', 'named'] } } },
    ]);
  });
});
