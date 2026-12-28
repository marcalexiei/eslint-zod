import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { mayAcceptUndefined } from './may-accept-undefined.js';
import { track } from './spec-helpers.js';
import { zodImportScope, zodMiniImportScope } from './zod-import-scope.js';

function check(code: string, scope = zodImportScope): boolean {
  const { find, tracker, sourceCode } = track(
    `import * as z from '${scope.sources[0]}';\n${code}`,
    { scope },
  );
  const { expression } = find<TSESTree.ExpressionStatement>(
    'Program > ExpressionStatement:last-child',
  );
  return mayAcceptUndefined(expression, { tracker, sourceCode });
}

describe('mayAcceptUndefined', () => {
  it.each([
    'z.any()',
    'z.unknown().describe("x")',
    'z.undefined()',
    'z.void()',
    'z.custom()',
    'z.string().optional()',
    'z.string().optional().readonly()',
    'z.string().nullish()',
    'z.string().default("x")',
    'z.string().prefault("x")',
    'z.string().catch("x")',
    'z.optional(z.string())',
    'z.nullable(z.unknown())',
    'z.preprocess((v) => v ?? "x", z.string())',
    'z.coerce.string().min(1)',
    'z.coerce.boolean()',
    'z.union([z.string(), z.undefined()])',
    'z.string().or(z.undefined())',
    'z.lazy(() => z.any())',
    'z.lazy(() => { return z.any(); })',
    'z.lazy(function () { return z.any(); })',
    'const Tag = z.string().optional(); Tag',
    'const Tag = z.string().optional(); Tag.describe("x")',
    'const options = [z.string(), z.undefined()]; z.union(options)',
    'import { Tag } from "./tag"; Tag.optional()',
    '(z.any() as z.ZodType)',
  ])('is true for %s', (code) => {
    expect(check(code)).toBe(true);
  });

  it.each([
    'z.string()',
    'z.string().nullable()',
    'z.object({ a: z.string().optional() })',
    'z.array(z.any())',
    'z.any().array()',
    'z.string().optional().nonoptional()',
    'z.custom((v) => typeof v === "string")',
    'z.coerce.number()',
    'z.union([z.string(), , z.number()])',
    'z.string().or(z.number())',
    'z.lazy(() => z.string())',
    'z.lazy(() => {})',
    'const Node = z.lazy(() => Node); Node',
    'import { Tag } from "./tag"; Tag',
    'makeItem()',
    'z.string()[method]()',
    'z.object({ a: z.any() }).shape.a',
  ])('is false for %s', (code) => {
    expect(check(code)).toBe(false);
  });

  it('visits each of many mutually recursive schemas once', () => {
    const names = Array.from({ length: 11 }, (_, index) => `Node${index}`);
    const declarations = names.map((name) => {
      const others = names.filter((other) => other !== name).join(', ');
      return `const ${name} = z.lazy(() => z.union([z.string(), ${others}]));`;
    });
    expect(check([...declarations, 'Node0'].join('\n'))).toBe(false);
  });

  it.each(['z.optional(z.string())', 'z._default(z.string(), "x")', 'z.any().check(z.refine(f))'])(
    'is true for %s in zod/mini',
    (code) => {
      expect(check(code, zodMiniImportScope)).toBe(true);
    },
  );
});
