import { describe, expect, it } from 'vitest';

import { buildZodChainReplacementFix } from './build-zod-chain-replacement-fix.js';
import { readSchema } from './spec-helpers.js';

/** The fixed code, or `null` when there is no fix. */
function replace(code: string, index: number): string | null {
  const { sourceCode, schema, applyFix } = readSchema(code);
  const method = schema.calls[index];
  return applyFix((fixer) =>
    buildZodChainReplacementFix({ sourceCode, fixer, schema, method, factoryName: method.name }),
  );
}

describe(buildZodChainReplacementFix, () => {
  it.each([
    ['z.number().int()', 'z.int()'],
    ['z.number().min(1).int()', 'z.int().min(1)'],
    ['z.number().min(1).max(5).int()', 'z.int().min(1).max(5)'],
    ["z.string().email('Invalid email')", "z.email('Invalid email')"],
  ])('rewrites %s up to its last call', (code, expected) => {
    expect(replace(code, readSchema(code).schema.calls.length - 1)).toBe(expected);
  });

  it('keeps the calls past the method: z.number().int().optional()', () => {
    expect(replace('z.number().int().optional()', 1)).toBe('z.int().optional()');
  });

  it.each([
    ['the factory name is computed', "z['number']().int()", 1],
    ['a method name is computed', "z.number()['min'](1).int()", 2],
    ['the chain starts at a property', 'z.object({}).shape.a.min(1).int()', 1],
    ['a comment sits inside the rewritten range', 'z.number() /* c */ .int()', 1],
    ['a receiver is parenthesized', '(z.number()).int()', 1],
    ['an in-between receiver is parenthesized', '(z.number().min(1)).int()', 2],
  ])('returns null when %s: %s', (_, code, index) => {
    expect(replace(code, index)).toBeNull();
  });
});
