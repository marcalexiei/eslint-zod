import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import {
  followArgumentValue,
  getArgumentValue,
  getIdentifierValue,
  skipTypeAssertions,
} from './get-binding-initializer.js';
import { LAST_CALL, lastExpression, read } from './spec-helpers.js';

describe(skipTypeAssertions, () => {
  it('removes every as, satisfies and ! around an expression', () => {
    const { find } = read('(value as never satisfies unknown)!;');
    expect(skipTypeAssertions(lastExpression(find))).toBe(find('Identifier'));
  });
});

describe(getIdentifierValue, () => {
  it.each([
    ['a binding that is never reassigned', 'let a = { b: 1 }; a;'],
    ['a binding with type assertions', 'const a = { b: 1 } as const; a;'],
    ['a type sharing the name', 'const a = { b: 1 }; type a = typeof a; interface a {} a;'],
  ])('returns the initializer of %s', (_, code) => {
    const { find, sourceCode } = read(code);
    const identifier = lastExpression(find) as TSESTree.Identifier;
    expect(getIdentifierValue(sourceCode, identifier)).toBe(find('ObjectExpression'));
  });

  it.each([
    ['a reassigned binding', 'let a = 1; a = 2; a;'],
    ['a re-declared binding', 'var a = 1; var a = 1; a;'],
    ['a destructured binding', 'const { a } = { a: 1 }; a;'],
    ['a binding that is not a variable', "import { a } from './a.js'; a;"],
    ['a name with no binding', 'a;'],
  ])('is null for %s', (_, code) => {
    const { find, sourceCode } = read(code);
    const identifier = lastExpression(find) as TSESTree.Identifier;
    expect(getIdentifierValue(sourceCode, identifier)).toBeNull();
  });
});

describe(getArgumentValue, () => {
  it('follows an identifier argument, assertions skipped', () => {
    const { find, sourceCode } = read("const a = 'NFD'; f(a as string);");
    const call = find<TSESTree.CallExpression>(LAST_CALL);
    expect(getArgumentValue(sourceCode, call.arguments[0])).toBe(
      find('VariableDeclarator > Literal'),
    );
  });

  it('is null for a spread or a missing argument', () => {
    const { find, sourceCode } = read('f(...a);');
    const call = find<TSESTree.CallExpression>(LAST_CALL);
    expect(getArgumentValue(sourceCode, call.arguments[0])).toBeNull();
    expect(getArgumentValue(sourceCode, undefined)).toBeNull();
  });
});

describe(followArgumentValue, () => {
  it.each([
    [
      'an argument through a chain of variables',
      'const a = { b: 1 }; const c = a; f(c as object);',
    ],
    ['nothing past a plain value', 'f({ b: 1 });'],
  ])('follows %s', (_, code) => {
    const { find, sourceCode } = read(code);
    const call = find<TSESTree.CallExpression>(LAST_CALL);
    expect(followArgumentValue(sourceCode, call.arguments[0])).toBe(find('ObjectExpression'));
  });

  it.each([
    ['a cycle', 'var a = b; var b = a; f(a);'],
    ['a name with no binding', 'f(a);'],
  ])('is null on %s', (_, code) => {
    const { find, sourceCode } = read(code);
    const call = find<TSESTree.CallExpression>(LAST_CALL);
    expect(followArgumentValue(sourceCode, call.arguments[0])).toBeNull();
  });
});
