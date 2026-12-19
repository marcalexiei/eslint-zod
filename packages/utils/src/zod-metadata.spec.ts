import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { getStaticPropertyName } from './get-static-property-name.js';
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
    expect(keysOf(code)).toStrictEqual(expected);
  });
});

describe('mayWriteZodMetadataId', () => {
  it.each([
    ["schema.meta({ id: 'Name' })", true],
    ["schema.meta({ title: 'Name' })", false],
    ['schema.meta(extra)', true],
    ["schema.register(registry, { id: 'Name' })", true],
    ["schema.register(registry, { title: 'Name' })", false],
    ['schema.register(registry)', false],
    ['schema.register(registry, extra)', true],
    ['schema.register(...args)', true],
    ["schema.openapi({ example: 'x' })", true],
    ["schema.describe('Name')", false],
    ['schema.min(1)', false],
  ])('%s', (code, expected) => {
    const node = parseCode(code).find<TSESTree.CallExpression>('CallExpression');
    const name =
      node.callee.type === AST_NODE_TYPES.MemberExpression
        ? (getStaticPropertyName(node.callee) ?? '')
        : '';
    expect(mayWriteZodMetadataId({ name, node })).toBe(expected);
  });
});
