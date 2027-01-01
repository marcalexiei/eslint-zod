import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { LAST_CALL, readSchema } from './spec-helpers.js';
import { zodCoreImportScope, zodImportScope, zodMiniImportScope } from './zod-import-scope.js';
import { ZodSchema, isZodCheckMethodName } from './zod-schema.js';

const names = (calls: ZodSchema['calls']): Array<string> => calls.map(({ name }) => name);

describe(ZodSchema, () => {
  it('splits a chain into its factory and methods', () => {
    const { schema, find } = readSchema('z.string().min(1)');
    const min = find<TSESTree.CallExpression>(LAST_CALL);

    expect(schema.factory).toBe('string');
    expect(schema.node).toBe(min);
    expect(names(schema.calls)).toStrictEqual(['string', 'min']);
    expect(schema.factoryCall).toBe(schema.calls[0]);
    expect(schema.methods).toStrictEqual([{ name: 'min', node: min, member: min.callee }]);
  });

  it('has only methods after a property access', () => {
    const { schema } = readSchema('z.object({}).shape.a.optional()');
    expect(schema.factory).toBeNull();
    expect(schema.factoryCall).toBeNull();
    expect(schema.isProven).toBe(true);
    expect(names(schema.methods)).toStrictEqual(['optional']);
  });

  it('tells its own calls from the ones behind a variable', () => {
    const { schema } = readSchema('const base = z.string().min(1); base.max(3)');
    expect(schema.binding?.name).toBe('base');
    expect(names(schema.calls)).toStrictEqual(['string', 'min', 'max']);
    expect(names(schema.ownCalls)).toStrictEqual(['max']);
  });

  it.each([
    ['z.string().min(1)', 2],
    ['z.string().min(1).array().min(1)', 2],
    // the factory is never the end, whatever its name
    ['z.array(z.string()).min(1)', 2],
  ])('%s keeps its type up to %i', (code, typeEnd) => {
    expect(readSchema(code).schema.typeEnd).toBe(typeEnd);
  });

  it.each([
    ['z.string()', zodImportScope, true],
    ['z.iso.date()', zodImportScope, true],
    ['const base = z.string(); base.optional()', zodImportScope, true],
    ["import { user } from './user.js'; user.optional()", zodImportScope, false],
    ['z.minLength(1)', zodMiniImportScope, false],
    ["z._default(z.string(), 'x')", zodMiniImportScope, true],
    ['z._string(C)', zodCoreImportScope, true],
    ['z._minLength(C, 1)', zodCoreImportScope, false],
  ])('%s is proven: %s', (code, scope, isProven) => {
    expect(readSchema(code, scope).schema.isProven).toBe(isProven);
  });
});

describe('constraints', () => {
  it.each([
    ['z.string()', zodImportScope, []],
    ['z.string().min(2).max(5)', zodImportScope, ['chained min@1', 'chained max@2']],
    ['z.object({}).shape.a.trim().min(2)', zodImportScope, ['chained trim@0', 'chained min@1']],
    ['const a = z.string().min(5); a.max(3)', zodImportScope, ['chained min@1', 'chained max@2']],
    [
      'z.string().check(z.minLength(2), z.maxLength(5))',
      zodMiniImportScope,
      ['check-argument minLength@1', 'check-argument maxLength@1'],
    ],
    ['z.string().with(z.minLength(2))', zodMiniImportScope, ['check-argument minLength@1']],
    [
      'z.array(x).check(z.maxLength(5)).check(z.length(3))',
      zodMiniImportScope,
      ['check-argument maxLength@1', 'check-argument length@2'],
    ],
    [
      'z.string().check(custom(), z.minLength(2), arg)',
      zodMiniImportScope,
      ['check-argument minLength@1'],
    ],
    ['z.string().check()', zodMiniImportScope, []],
  ])('reads the constraints of %s', (code, scope, expected) => {
    const { constraints } = readSchema(code, scope).schema;
    expect(
      constraints.map(({ origin, name, callIndex }) => `${origin} ${name}@${callIndex}`),
    ).toStrictEqual(expected);
  });

  it('points at the call, and at the chained call it sits in', () => {
    const chained = readSchema('z.string().min(2)').schema;
    expect(chained.constraints[0]).toMatchObject({ node: chained.node, call: chained.calls[1] });

    const { schema } = readSchema('z.string().check(z.minLength(2))', zodMiniImportScope);
    expect(schema.constraints[0].node).toBe(schema.node.arguments[0]);
    expect(schema.constraints[0].call).toBe(schema.calls[1]);
  });
});

describe(isZodCheckMethodName, () => {
  it.each([
    ['check', true],
    ['with', true],
    ['min', false],
  ])('%s: %s', (name, expected) => {
    expect(isZodCheckMethodName(name)).toBe(expected);
  });
});
