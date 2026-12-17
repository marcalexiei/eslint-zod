import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { getZodMetadataKeys, mayRegisterZodMetadataId } from './zod-metadata.js';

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

describe('mayRegisterZodMetadataId', () => {
  it.each([
    ["z.string().meta({ id: 'Tag' })", true],
    ['z.string().meta(tagMeta)', true],
    ["z.string().register(z.globalRegistry, { title: 'Tag' })", true],
    ["z.object({ tag: z.string().meta({ id: 'Tag' }) })", true],
    ["z.string().check(z.meta({ id: 'Tag' }))", true],
    ["z.string().check(meta({ id: 'Tag' }))", true],
    ["z.string().meta({ description: 'A tag' })", false],
    ["z.string().describe('A tag')", false],
    ["z.string()[name]({ id: 'Tag' })", false],
    ["makeSchema()({ id: 'Tag' })", false],
    ['Tag', false],
  ])('%s', (code, expected) => {
    const expression = parseCode(code).find('Program > ExpressionStatement > *');
    expect(mayRegisterZodMetadataId(expression)).toBe(expected);
  });
});
