import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { LAST_CALL, track } from './spec-helpers.js';
import { zodImportScope } from './zod-import-scope.js';

const IMPORTS = `
  import * as z from 'zod';
  import * as ns from './schemas.js';
  import { imported, makeSchema } from './schemas.js';
`;

function getCalls(code: string): Array<string> | null {
  const { find, tracker, sourceCode } = track(`${IMPORTS}\n${code}`);
  const calls = tracker.getImportedSchemaCalls(find<TSESTree.CallExpression>(LAST_CALL));
  return calls?.map((call) => sourceCode.getText(call)) ?? null;
}

describe('getImportedSchemaCalls', () => {
  it.each([
    ['imported.optional()', ['imported.optional()']],
    ['imported.optional().default(1)', ['imported.optional()', 'imported.optional().default(1)']],
    ['imported.shape["id"].nullable()', ['imported.shape["id"].nullable()']],
    ['ns.user.optional()', ['ns.user.optional()']],
    ['(imported as z.ZodString).min(1)', ['(imported as z.ZodString).min(1)']],
    ["imported.openapi({ example: 'x' })", ["imported.openapi({ example: 'x' })"]],
    [
      'const base = imported.optional(); base.nullable()',
      ['imported.optional()', 'base.nullable()'],
    ],
  ])('gives the calls of %s', (code, expected) => {
    expect(getCalls(code)).toStrictEqual(expected);
  });

  it.each([
    'imported()',
    'makeSchema().optional()',
    'ns.optional()',
    'imported.uuid()',
    'imported.number.int()',
    'imported.toLowerCase()',
    'imported.parse(x).optional()',
    'imported[key]()',
    'imported[key].optional()',
    'unknown.optional()',
    'z.string().optional()',
    'z.optional()',
    'const loop = loop.optional(); loop.nullable()',
    'const { user } = imported; user.optional()',
    'let base = imported; base = other; base.optional()',
    '[imported].optional()',
  ])('is null for %s', (code) => {
    expect(getCalls(code)).toBeNull();
  });

  it('needs a tracker with a sourceCode', () => {
    const { find } = track('imported.optional()');
    const tracker = zodImportScope.createTracker({ kind: 'value', settings: {} });
    expect(() => tracker.getImportedSchemaCalls(find<TSESTree.CallExpression>(LAST_CALL))).toThrow(
      'needs a tracker created with a `sourceCode`',
    );
  });
});
