import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { getZodMetadataKeys, mayWriteZodMetadataId } from './zod-metadata.js';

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

describe('mayWriteZodMetadataId', () => {
  it.each([
    ['meta', "schema.meta({ id: 'Name' })", true],
    ['meta', "schema.meta({ title: 'Name' })", false],
    ['meta', 'schema.meta(extra)', true],
    ['register', "schema.register(registry, { id: 'Name' })", true],
    ['register', "schema.register(registry, { title: 'Name' })", false],
    ['register', 'schema.register(registry)', false],
    ['register', 'schema.register(registry, extra)', true],
    ['register', 'schema.register(...args)', true],
    ['openapi', "schema.openapi({ example: 'x' })", true],
    ['describe', "schema.describe('Name')", false],
    ['min', 'schema.min(1)', false],
  ])('%s: %s', (name, code, expected) => {
    const node = parseCode(code).find<TSESTree.CallExpression>('CallExpression');
    expect(mayWriteZodMetadataId({ name, node })).toBe(expected);
  });
});
