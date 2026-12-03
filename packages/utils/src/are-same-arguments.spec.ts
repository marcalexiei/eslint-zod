import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { areSameArguments } from './are-same-arguments.js';
import type { SourceCode } from './rule-types.js';

/** Compares the arguments of the `f(...)` and `g(...)` calls in `code`. */
function compare(code: string): boolean {
  const { find, sourceCode } = parseCode(code);
  const argumentsOf = (name: string): Array<TSESTree.CallExpressionArgument> =>
    find<TSESTree.CallExpression>(`CallExpression[callee.name="${name}"]`).arguments;
  return areSameArguments(argumentsOf('f'), argumentsOf('g'), sourceCode as unknown as SourceCode);
}

describe('areSameArguments', () => {
  it.each([
    'f(); g();',
    'f(-1, `a`, /b/); g(-1, `a`, /b/);',
    'f([1, { a: 2 }]); g([1, { a: 2 }]);',
    'f([] as string[]); g([]);',
    'const a = h(); f(a); g(a!);',
  ])('is true for %s', (code) => {
    expect(compare(code)).toBe(true);
  });

  it.each([
    'f(1); g();',
    'f(1); g(2);',
    'f(1); g("1");',
    'f([,]); g([,]);',
    'f({ [a]: 1 }); g({ [a]: 1 });',
    'f(a.b); g(a.b);',
    'f(h()); g(h());',
    'f(unresolved); g(unresolved);',
    'let a = 1; f(a); a = 2; g(a);',
    'const a = 1; f(a); function build(a) { g(a); }',
  ])('is false for %s', (code) => {
    expect(compare(code)).toBe(false);
  });
});
