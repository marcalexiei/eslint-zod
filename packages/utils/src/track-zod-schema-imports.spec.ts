import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import type { ZodSchemaMeta } from './detect-zod-schema-root-node.js';
import type { SourceCode } from './rule-types.js';
import { LAST_CALL, track } from './spec-helpers.js';
import type { ZodSchemaImportTracker, ZodTrackerOptions } from './track-zod-schema-imports.js';
import { zodImportScope, zodMiniImportScope } from './zod-import-scope.js';
import type { ZodImportScope } from './zod-import-scope.js';

type Call = TSESTree.CallExpression;

/** The chain of the last call, and the tracker that walked it. */
function chainOf(code: string): {
  tracker: ZodSchemaImportTracker;
  call: Call;
  names: Array<string>;
} {
  const { tracker, find } = track(code);
  const call = find<Call>(LAST_CALL);
  return { tracker, call, names: tracker.collectZodChainMethods(call).map((item) => item.name) };
}

function rootOf(tracker: ZodSchemaImportTracker, call: Call): ZodSchemaMeta {
  const meta = tracker.detectZodSchemaRootNode(call);
  if (meta === null) {
    throw new Error('the call is not a zod schema');
  }
  return meta;
}

describe('createTracker', () => {
  it('each createTracker() call returns an independent instance', () => {
    const { tracker } = track("import * as z from 'zod';");
    expect(tracker.isZodNamespace('z')).toBe(true);
    expect(zodImportScope.createTracker({ kind: 'value', settings: {} }).isZodNamespace('z')).toBe(
      false,
    );
  });
});

describe('importDeclarationListener', () => {
  it.each([["import * as z from 'zod';"], ["import z from 'zod';"], ["import { z } from 'zod';"]])(
    'tracks a namespace: %s',
    (code) => {
      expect(track(code).tracker.isZodNamespace('z')).toBe(true);
    },
  );

  it('tracks named imports, aliased or not', () => {
    const { tracker } = track("import { string, number as zodNumber } from 'zod';");
    expect(tracker.getNamedImportOriginal('string')).toBe('string');
    expect(tracker.getNamedImportOriginal('zodNumber')).toBe('number');
    expect(tracker.getNamedImportLocal('number')).toBe('zodNumber');
  });

  it('reads a string-literal import name', () => {
    const { tracker } = track("import { 'string' as s } from 'zod';");
    expect(tracker.getNamedImportOriginal('s')).toBe('string');
  });

  it('ignores sources outside the scope', () => {
    expect(track("import * as _ from 'lodash';").tracker.isZodNamespace('_')).toBe(false);
    const mini = { scope: zodMiniImportScope };
    expect(track("import * as z from 'zod';", mini).tracker.isZodNamespace('z')).toBe(false);
    expect(track("import * as z from 'zod/mini';", mini).tracker.isZodNamespace('z')).toBe(true);
  });
});

describe('configured import sources', () => {
  const settings = {
    zod: {
      importSources: [
        '~/lib/zod',
        { source: '@hono/zod-openapi', export: 'z' },
        { source: '~/lib/default', export: 'default' },
      ],
    },
  };

  it.each([
    ["import * as z from '~/lib/zod';", 'z'],
    ["import { z as zod } from '~/lib/zod';", 'zod'],
  ])('tracks a mirror namespace like zod itself: %s', (code, local) => {
    expect(track(code, { settings }).tracker.isZodNamespace(local)).toBe(true);
  });

  it('tracks a mirror named import like zod itself', () => {
    const { tracker } = track("import { string as s } from '~/lib/zod';", { settings });
    expect(tracker.getNamedImportOriginal('s')).toBe('string');
  });

  it.each([
    ["import { z } from '@hono/zod-openapi';", 'z'],
    ["import { z as zod } from '@hono/zod-openapi';", 'zod'],
    ["import { createRoute, z } from '@hono/zod-openapi';", 'z'],
    ["import z from '~/lib/default';", 'z'],
    ["import { default as zod } from '~/lib/default';", 'zod'],
  ])('tracks the configured export as the namespace: %s', (code, local) => {
    const { tracker } = track(code, { settings });
    expect(tracker.isZodNamespace(local)).toBe(true);
    expect(tracker.getZodImportBindings().map((binding) => binding.name)).toStrictEqual(['*']);
  });

  it.each([
    "import * as z from '@hono/zod-openapi';",
    "import { createRoute } from '@hono/zod-openapi';",
    "import * as z from '~/lib/default';",
    "import { z } from '~/lib/default';",
  ])('ignores the other specifiers of an export source: %s', (code) => {
    expect(track(code, { settings }).tracker.getZodImportBindings()).toStrictEqual([]);
  });

  it('records a type-only namespace export by tracker kind', () => {
    const code = "import { type z } from '@hono/zod-openapi';";
    expect(track(code, { settings }).tracker.isZodNamespace('z')).toBe(false);
    expect(track(code, { settings, kind: 'all' }).tracker.isZodNamespace('z')).toBe(true);
  });

  it('ignores configured sources without the settings', () => {
    expect(track("import { z } from '@hono/zod-openapi';").tracker.isZodNamespace('z')).toBe(false);
  });

  it('tells which declarations accept a named zod export', () => {
    const { tracker, findAll } = track(
      [
        "import * as a from 'zod';",
        "import * as b from '~/lib/zod';",
        "import { z } from '@hono/zod-openapi';",
        "import d from '~/lib/default';",
      ].join('\n'),
      { settings },
    );
    expect(
      findAll<TSESTree.ImportDeclaration>('ImportDeclaration').map((declaration) =>
        tracker.acceptsNamedZodImports(declaration),
      ),
    ).toStrictEqual([true, true, false, false]);
  });
});

describe('collectZodChainMethods', () => {
  it('collects a namespace chain with its nodes: z.number().min(1)', () => {
    const { tracker, find } = track("import * as z from 'zod'; z.number().min(1);");
    const min = find<Call>(LAST_CALL);
    const number = find<Call>('CallExpression[callee.property.name="number"]');

    expect(tracker.collectZodChainMethods(min)).toStrictEqual([
      { name: 'number', node: number, member: number.callee },
      { name: 'min', node: min, member: min.callee },
    ]);
  });

  it('collects a named chain, the factory without a member: string().optional()', () => {
    const { tracker, find } = track("import { string } from 'zod'; string().optional();");
    const optional = find<Call>(LAST_CALL);

    expect(
      tracker.collectZodChainMethods(optional).map((item) => [item.name, item.member]),
    ).toStrictEqual([
      ['string', null],
      ['optional', optional.callee],
    ]);
  });

  it.each([
    ["z['string']()"],
    // A partial `['transform', 'readonly']` would no longer start at the factory.
    ["z['string']().transform(f).readonly()"],
    ["z.string()['min'](1)"],
    ['z[factory]()'],
  ])('returns [] rather than a partial chain: %s', (expression) => {
    expect(chainOf(`import * as z from 'zod'; ${expression};`).names).toStrictEqual([]);
  });
});

describe('getZodChainFactory', () => {
  it.each([
    ["import * as z from 'zod'; z.string().optional();", '[callee.property.name="string"]'],
    [
      "import * as z from 'zod'; z.coerce.boolean().optional();",
      '[callee.property.name="boolean"]',
    ],
    ["import { string } from 'zod'; string().optional();", '[callee.name="string"]'],
  ])('returns the factory call: %s', (code, factory) => {
    const { tracker, find } = track(code);
    expect(tracker.getZodChainFactory(find<Call>(LAST_CALL))?.node).toBe(
      find(`CallExpression${factory}`),
    );
  });

  it.each([
    ["import * as z from 'zod'; z.object({}).shape.a.optional();"],
    ["import * as z from 'zod'; z['string']().optional();"],
  ])('returns null for a chain that starts at a method, or is empty: %s', (code) => {
    const { tracker, call } = chainOf(code);
    expect(tracker.getZodChainFactory(call)).toBeNull();
  });
});

describe('getZodSchemaChainEnd', () => {
  it.each([
    ["import * as z from 'zod'; z.string().min(1);", 2, 2],
    ["import * as z from 'zod'; z.string().min(1).parse(x).trim();", 2, 2],
    ["import * as z from 'zod'; z.string().min(1).array().min(1);", 4, 2],
    // the factory is never the end, whatever its name
    ["import { parse } from 'zod'; parse(schema, x);", 1, 1],
    ["import * as z from 'zod'; z.array(z.string()).min(1);", 2, 2],
    // after a property access, the first method is not the factory
    ["import * as z from 'zod'; z.object({}).shape.a.parse(x);", 0, 0],
  ])('%s ends at %i, or %i at a type change', (code, end, typeChangeEnd) => {
    const { tracker, call } = chainOf(code);
    const chain = tracker.collectZodChainMethods(call);
    expect(tracker.getZodSchemaChainEnd(chain)).toBe(end);
    expect(tracker.getZodSchemaChainEnd(chain, { typeChange: true })).toBe(typeChangeEnd);
  });
});

function findChainedMethod(code: string, methodName: string | Array<string>): unknown {
  const { tracker, call } = chainOf(code);
  return tracker.findZodChainedMethod(call, rootOf(tracker, call), methodName);
}

describe('findZodChainedMethod', () => {
  it('returns null when the method is not chained: z.number().min(0)', () => {
    expect(findChainedMethod("import * as z from 'zod'; z.number().min(0);", 'finite')).toBeNull();
  });

  it('finds a chained method with its callee: z.number().min(0).finite()', () => {
    const { tracker, call } = chainOf("import * as z from 'zod'; z.number().min(0).finite();");
    expect(tracker.findZodChainedMethod(call, rootOf(tracker, call), 'finite')).toStrictEqual({
      name: 'finite',
      methods: tracker.collectZodChainMethods(call),
      index: 2,
      member: call.callee,
    });
  });

  it('takes the first chained of several names: z.number().safe().int()', () => {
    expect(
      findChainedMethod("import * as z from 'zod'; z.number().safe().int();", ['int', 'safe']),
    ).toMatchObject({ name: 'safe', index: 1 });
  });

  it('does not mistake an aliased factory for the method: finite().min(0)', () => {
    const code = "import { number as finite } from 'zod'; finite().min(0);";
    // The head carries the export name, not the local alias.
    expect(chainOf(code).names).toStrictEqual(['number', 'min']);
    expect(findChainedMethod(code, 'finite')).toBeNull();
  });

  it("matches without a callee when the chain is unnameable: z['number']().finite()", () => {
    expect(
      findChainedMethod("import * as z from 'zod'; z['number']().finite();", 'finite'),
    ).toStrictEqual({
      name: 'finite',
      methods: [],
      index: -1,
      member: null,
    });
  });
});

/** The schema types `onSchema` sees over `code`, with the given filter. */
function visit(
  code: string,
  schemaType?: string | Array<string>,
  scope: ZodImportScope = zodImportScope,
): Array<string> {
  const { findAll } = parseCode(code);
  const seen: Array<string> = [];
  const visitor = scope.createTracker({ kind: 'value', settings: {} }).createSchemaVisitor({
    schemaType,
    onSchema: (_node, meta) => {
      seen.push(meta.schemaType);
    },
  });
  for (const node of findAll('ImportDeclaration')) {
    visitor.ImportDeclaration?.(node as TSESTree.ImportDeclaration);
  }
  for (const node of findAll<Call>('CallExpression')) {
    visitor.CallExpression?.(node);
  }
  return seen;
}

describe('createSchemaVisitor', () => {
  const CODE = "import * as z from 'zod'; z.string(); z.boolean(); z.number(); lodash.map();";

  it('throws for localSchemas when the tracker was built without a sourceCode', () => {
    const tracker = zodImportScope.createTracker({ kind: 'value', settings: {} });
    expect(() => tracker.createSchemaVisitor({ localSchemas: true, onSchema: () => {} })).toThrow(
      /sourceCode/,
    );
  });

  it('wires the import listener itself and skips calls that are not zod schemas', () => {
    expect(visit(CODE)).toStrictEqual(['string', 'boolean', 'number']);
  });

  it('filters on one schemaType or a list', () => {
    expect(visit(CODE, 'string')).toStrictEqual(['string']);
    expect(visit(CODE, ['string', 'number'])).toStrictEqual(['string', 'number']);
  });

  it('respects the tracker scope: a zod/mini tracker ignores `zod` imports', () => {
    expect(visit(CODE, undefined, zodMiniImportScope)).toStrictEqual([]);
  });
});

describe('getZodImportBindings', () => {
  it('records each specifier with the declaration it came from', () => {
    const { tracker, program } = track("import z, { string as str } from 'zod';");
    const bindings = tracker.getZodImportBindings();

    expect(bindings.map(({ name, local }) => [name, local.name])).toStrictEqual([
      ['*', 'z'],
      ['string', 'str'],
    ]);
    expect(bindings.every((item) => item.declaration === program.body[0])).toBe(true);
  });

  it('records a named z import as a namespace binding', () => {
    const { tracker } = track("import { z } from 'zod';");
    expect(tracker.getZodImportBindings().map((item) => item.name)).toStrictEqual(['*']);
  });

  it('ignores sources outside the scope', () => {
    const { tracker } = track("import * as z from 'zod';", { scope: zodMiniImportScope });
    expect(tracker.getZodImportBindings()).toStrictEqual([]);
  });
});

describe('createTracker kind', () => {
  const MIXED = [
    "import { type output, string } from 'zod';",
    "import type { infer } from 'zod';",
    "import * as z from 'zod';",
  ].join('\n');

  function names(kind: ZodTrackerOptions['kind']): Array<string> {
    return track(MIXED, { kind })
      .tracker.getZodImportBindings()
      .map((item) => item.name);
  }

  it("kind 'value' skips type-only declarations and specifiers", () => {
    expect(names('value')).toStrictEqual(['string', '*']);
    expect(track(MIXED).tracker.getNamedImportOriginal('output')).toBeUndefined();
  });

  it("kind 'type' is the exact mirror", () => {
    expect(names('type')).toStrictEqual(['output', 'infer']);
    expect(track(MIXED, { kind: 'type' }).tracker.isZodNamespace('z')).toBe(false);
  });

  it("kind 'all' records both, for rules reading a type position", () => {
    expect(names('all')).toStrictEqual(['output', 'string', 'infer', '*']);
  });
});

describe('resolveZodImport', () => {
  it('throws when the tracker was built without a sourceCode', () => {
    const { find } = parseCode('z;');
    const tracker = zodImportScope.createTracker({ kind: 'value', settings: {} });
    expect(() => tracker.resolveZodImport(find('Identifier'))).toThrow(/sourceCode/);
  });

  it('returns null for a node that cannot name an import', () => {
    const { tracker, find } = track("import * as z from 'zod'; z();");
    expect(tracker.resolveZodImport(find(LAST_CALL))).toBeNull();
    expect(tracker.resolveZodExport(find(LAST_CALL))).toBeNull();
  });

  it('resolves an identifier bound once, by a zod import', () => {
    const { tracker, find } = track("import * as z from 'zod'; z;");
    expect(tracker.resolveZodImport(find('ExpressionStatement > Identifier'))).toMatchObject({
      name: '*',
      local: find('ImportNamespaceSpecifier > Identifier'),
    });
  });

  it('returns null when the binding is declared again', () => {
    const { tracker, find } = track("import * as z from 'zod'; function z() {} z;");
    expect(tracker.resolveZodImport(find('ExpressionStatement > Identifier'))).toBeNull();
  });
});

/** Resolves each top-level expression statement after `code`'s declarations. */
function resolveAll(code: string): Array<unknown> {
  const { tracker, findAll } = track(`import * as z from 'zod';\n${code}`);
  return findAll<TSESTree.ExpressionStatement>('Program > ExpressionStatement').map((item) =>
    tracker.resolveZodSchema(item.expression),
  );
}

describe('resolveZodSchema', () => {
  it('throws when the tracker was built without a sourceCode', () => {
    const { find } = parseCode('z.string();');
    const tracker = zodImportScope.createTracker({ kind: 'value', settings: {} });
    expect(() => tracker.resolveZodSchema(find(LAST_CALL))).toThrow(/sourceCode/);
  });

  it('resolves an import-rooted chain, outermost or not', () => {
    const { tracker, find } = track("import * as z from 'zod'; z.string().optional();");
    tracker.resolveZodSchema(find(LAST_CALL));
    expect(
      tracker.resolveZodSchema(find('CallExpression[callee.property.name="string"]')),
    ).toMatchObject({ schemaType: 'string', methods: ['string'] });
  });

  it('follows a const and appends the methods called on it', () => {
    expect(resolveAll('const base = z.string();\nbase.nullable().optional();')).toMatchObject([
      {
        schemaDecl: 'namespace',
        schemaType: 'string',
        methods: ['string', 'nullable', 'optional'],
      },
    ]);
  });

  it('reads a literal method key and unwraps TS assertions', () => {
    expect(
      resolveAll("const base = z.string();\n(base satisfies unknown)['optional']();"),
    ).toMatchObject([{ methods: ['string', 'optional'] }]);
  });

  it('returns null for a parse result, a helper call or a non-schema method', () => {
    const code = [
      'const parsed = z.string().parse(input);',
      'const base = z.string();',
      'z.string().parse(input);',
      'parsed.trim();',
      'z.prettifyError(error);',
      'base.safeParse(input);',
    ].join('\n');
    expect(resolveAll(code)).toStrictEqual([null, null, null, null]);
  });

  it('follows a let that is never reassigned', () => {
    expect(resolveAll('let base = z.string();\nbase;')).toMatchObject([{ schemaType: 'string' }]);
  });

  it('returns null for a binding it cannot settle, or a cycle', () => {
    const code = [
      'let mutable = z.string();',
      'mutable = z.number();',
      'let declared;',
      'const { destructured } = z.string();',
      'var redeclared = z.string();',
      'var redeclared = z.string();',
      'const self = self.optional();',
      'mutable; declared; destructured; redeclared; self; unknown;',
    ].join('\n');
    // `mutable = …` is an expression statement too, and is no schema.
    expect(resolveAll(code)).toStrictEqual(Array.from({ length: 7 }, () => null));
  });

  it('resolves each node once', () => {
    const { sourceCode, find } = parseCode(
      "import * as z from 'zod'; const base = z.string(); base;",
    );
    let calls = 0;
    const counting = Object.create(sourceCode, {
      getScope: {
        value: (node: never) => {
          calls += 1;
          return sourceCode.getScope(node);
        },
      },
    }) as SourceCode;
    const tracker = zodImportScope.createTracker({
      kind: 'value',
      settings: {},
      sourceCode: counting,
    });
    tracker.importDeclarationListener(find('ImportDeclaration'));
    const identifier = find('ExpressionStatement > Identifier');

    tracker.resolveZodSchema(identifier);
    tracker.resolveZodSchema(identifier);
    expect(calls).toBe(1);
  });
});

/** The chain of `code`'s last call, as names, with where its local part starts. */
function namesOf(code: string): { names: Array<string>; localStart: number; binding?: string } {
  const { tracker, find } = track(`import * as z from 'zod';\n${code}`);
  const chain = tracker.collectZodSchemaChain(find(LAST_CALL));
  return {
    names: chain.methods.map((item) => item.name),
    localStart: chain.localStart,
    ...(chain.binding && { binding: chain.binding.name }),
  };
}

describe('collectZodSchemaChain', () => {
  it('throws when the tracker was built without a sourceCode', () => {
    const { find } = parseCode('z.string();');
    const tracker = zodImportScope.createTracker({ kind: 'value', settings: {} });
    expect(() => tracker.collectZodSchemaChain(find(LAST_CALL))).toThrow(/sourceCode/);
  });

  it('is the local chain when it starts at a zod import', () => {
    expect(namesOf('z.string().min(1);')).toStrictEqual({
      names: ['string', 'min'],
      localStart: 0,
    });
  });

  it('prepends the chain behind each binding', () => {
    expect(
      namesOf(
        'const a = z.string().min(5);\nconst b = a as z.ZodString;\nconst c = b.trim();\nc.max(3);',
      ),
    ).toStrictEqual({ names: ['string', 'min', 'trim', 'max'], localStart: 3, binding: 'c' });
  });

  it('reads through an asserted receiver', () => {
    expect(namesOf('const a = z.string().min(5);\n(a as z.ZodString).max(3);')).toStrictEqual({
      names: ['string', 'min', 'max'],
      localStart: 2,
      binding: 'a',
    });
  });

  it('collects constraints across the binding, indexed into the whole chain', () => {
    const { tracker, find } = track(
      "import * as z from 'zod/mini';\nconst a = z.string().check(z.minLength(5));\na.check(z.maxLength(3));",
      { scope: zodMiniImportScope },
    );
    const { methods } = tracker.collectZodSchemaChain(find(LAST_CALL));
    const constraints = tracker.collectZodChainConstraints(methods);
    expect(constraints.map((item) => [item.name, item.chainIndex])).toStrictEqual([
      ['minLength', 1],
      ['maxLength', 2],
    ]);
  });

  it('reads a chain once', () => {
    const { tracker, find } = track("import * as z from 'zod';\nconst a = z.string();\na.min(1);");
    const call = find<TSESTree.CallExpression>(LAST_CALL);
    expect(tracker.collectZodSchemaChain(call)).toBe(tracker.collectZodSchemaChain(call));
  });

  it('stops at a binding that is not provably a schema', () => {
    expect(namesOf('let a = z.string();\na = z.number();\na.min(1);')).toStrictEqual({
      names: ['min'],
      localStart: 0,
    });
  });

  it('is empty when the chain behind the binding is unnameable', () => {
    expect(namesOf("const a = z['string']().min(5);\na.max(3);")).toStrictEqual({
      names: [],
      localStart: 0,
      binding: 'a',
    });
  });
});
