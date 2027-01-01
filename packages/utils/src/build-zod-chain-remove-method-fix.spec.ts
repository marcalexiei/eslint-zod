import { describe, expect, it } from 'vitest';

import { buildZodChainRemoveMethodFix } from './build-zod-chain-remove-method-fix.js';
import { readSchema } from './spec-helpers.js';

/** The fixed code, or `null` when there is no fix. */
function remove(code: string, index: number): string | null {
  const { sourceCode, schema, applyFix } = readSchema(code);
  return applyFix((fixer) =>
    buildZodChainRemoveMethodFix({ fixer, method: schema.calls[index], sourceCode }),
  );
}

describe(buildZodChainRemoveMethodFix, () => {
  it.each([
    ['z.number().min(0).finite()', 2, 'z.number().min(0)'],
    ['z.number().min(0).finite()', 1, 'z.number().finite()'],
    ['z.number().finite() /* c */', 1, 'z.number() /* c */'],
  ])('removes from %s the call at %i', (code, index, expected) => {
    expect(remove(code, index)).toBe(expected);
  });

  it.each([
    ['a computed name', "z.number()['finite']()", 1],
    ['a parenthesized receiver', '(z.number()).finite()', 1],
    ['a comment in the removed text', 'z.number() /* c */ .finite()', 1],
  ])('returns null for %s: %s', (_, code, index) => {
    expect(remove(code, index)).toBeNull();
  });
});
