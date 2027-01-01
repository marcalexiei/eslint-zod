import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { getStaticPropertyName } from './get-static-property-name.js';
import { mayWriteZodDescription, mayWriteZodMetadataId } from './zod-metadata.js';
import type { ZodSchemaConstraint } from './zod-schema.js';

function readCall(code: string): Pick<ZodSchemaConstraint, 'name' | 'node'> {
  const node = parseCode(code).find<TSESTree.CallExpression>('CallExpression');
  const { callee } = node;
  const name = callee.type === AST_NODE_TYPES.MemberExpression ? getStaticPropertyName(callee) : '';
  return { name: name ?? '', node };
}

describe(mayWriteZodDescription, () => {
  it.each([
    ["schema.describe('Name')", true],
    ["schema.meta({ title: 'Name', 'description': 'name' })", true],
    ["schema.meta({ title: 'Name' } as const)", false],
    ["schema.register(registry, { title: 'Name' })", true],
    ['schema.meta()', true],
    ['schema.meta(extra)', true],
    ['schema.meta({ ...extra })', true],
    ['schema.meta({ [key]: 1 })', true],
    ['schema.meta(...extra)', true],
    ["schema.openapi({ example: 'x' })", true],
    ['schema.min(1)', false],
  ])('%s', (code, expected) => {
    expect(mayWriteZodDescription(readCall(code))).toBe(expected);
  });
});

describe(mayWriteZodMetadataId, () => {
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
    expect(mayWriteZodMetadataId(readCall(code))).toBe(expected);
  });
});
