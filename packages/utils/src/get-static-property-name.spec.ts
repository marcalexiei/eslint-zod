import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { getStaticPropertyName } from './get-static-property-name.js';

const memberName = (code: string): string | null =>
  getStaticPropertyName(parseCode(code).find<TSESTree.MemberExpression>('MemberExpression'));

const keyName = (code: string): string | null =>
  getStaticPropertyName(parseCode(code).find<TSESTree.Property>('Property'));

describe('getStaticPropertyName', () => {
  it.each([
    ['obj.name', 'name'],
    ["obj['name']", 'name'],
    ['obj[`name`]', 'name'],
  ])('reads the member %s', (code, expected) => {
    expect(memberName(code)).toBe(expected);
  });

  it.each([
    ['obj[name]'],
    ['obj[0]'],
    // eslint-disable-next-line no-template-curly-in-string -- the code is a template literal
    ['obj[`na${me}`]'],
    ['obj[a + b]'],
  ])('returns null for the member %s', (code) => {
    expect(memberName(code)).toBeNull();
  });

  it.each([
    ['({ name: 1 })', 'name'],
    ["({ 'name': 1 })", 'name'],
    ["({ ['name']: 1 })", 'name'],
    ['({ [`name`]: 1 })', 'name'],
  ])('reads the key of %s', (code, expected) => {
    expect(keyName(code)).toBe(expected);
  });

  it('returns null for a computed identifier key', () => {
    expect(keyName('({ [name]: 1 })')).toBeNull();
  });
});
