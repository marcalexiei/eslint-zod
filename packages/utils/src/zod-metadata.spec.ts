import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { getZodMetadataKeys } from './zod-metadata.js';

function keysOf(code: string): Array<string> | null {
  const node = parseCode(code).find<TSESTree.CallExpression>('CallExpression');
  const { name } = (node.callee as TSESTree.MemberExpression).property as TSESTree.Identifier;
  const keys = getZodMetadataKeys({ name, node });
  return keys && [...keys];
}

describe('getZodMetadataKeys', () => {
  it.each([
    ["schema.describe('Name')", ['description']],
    ["schema.meta({ title: 'Name', 'id': 'name' })", ['title', 'id']],
    ["schema.openapi({ example: 'x' } as const)", ['example']],
    ["schema.register(registry, { title: 'Name' })", null],
    ['schema.meta()', null],
    ['schema.meta(extra)', null],
    ['schema.meta({ ...extra })', null],
    ['schema.meta({ [key]: 1 })', null],
    ['schema.meta(...extra)', null],
    ["schema.openapi('User')", null],
  ])('%s', (code, expected) => {
    expect(keysOf(code)).toEqual(expected);
  });
});
