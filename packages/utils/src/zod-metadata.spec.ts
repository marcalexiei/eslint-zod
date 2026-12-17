import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { getZodMetadataKeys } from './zod-metadata.js';

function keysOf(code: string): Array<string> | null {
  const keys = getZodMetadataKeys(parseCode(code).find<TSESTree.CallExpression>('CallExpression'));
  return keys && [...keys];
}

describe('getZodMetadataKeys', () => {
  it.each([
    ["schema.describe('Name')", null],
    ["schema.meta({ title: 'Name', 'id': 'name' })", ['title', 'id']],
    ["schema.meta({ example: 'x' } as const)", ['example']],
    ["schema.register(registry, { title: 'Name' })", null],
    ['schema.meta()', null],
    ['schema.meta(extra)', null],
    ['schema.meta({ ...extra })', null],
    ['schema.meta({ [key]: 1 })', null],
    ['schema.meta(...extra)', null],
  ])('%s', (code, expected) => {
    expect(keysOf(code)).toEqual(expected);
  });
});
