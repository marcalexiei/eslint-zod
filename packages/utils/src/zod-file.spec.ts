import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import type { RuleListener, SourceCode } from './rule-types.js';
import { LAST_CALL, lastExpression, read, readSchema } from './spec-helpers.js';
import type { ZodFile } from './zod-file.js';
import { ZodImportScope, zodImportScope, zodMiniImportScope } from './zod-import-scope.js';
import type { ZodSchema } from './zod-schema.js';

type Call = TSESTree.CallExpression;

const IMPORTS = `
  import * as z from 'zod';
  import * as ns from './schemas.js';
  import { imported, makeSchema } from './schemas.js';
`;

const settings = {
  zod: {
    importSources: [
      '~/lib/zod',
      { source: '@hono/zod-openapi', export: 'z' },
      { source: '~/lib/default', export: 'default' },
    ],
  },
};

const importsOf = (file: ZodFile): Array<[string, string]> =>
  file.imports.map(({ name, local }) => [name, local.name]);

const describeSchema = (schema: ZodSchema | null): string | null =>
  schema && [schema.factory ?? '?', ...schema.methods.map(({ name }) => name)].join(' ');

/** The schema of the last call, as its factory (`?` when unknown) and its methods. */
function getChain(code: string): string | null {
  const { file, find } = read(`${IMPORTS}\n${code}`);
  return describeSchema(file.getChain(find(LAST_CALL)));
}

/** The expression of the last statement, resolved. */
function resolveSchema(code: string): string | null {
  const { file, find } = read(`${IMPORTS}\n${code}`);
  return describeSchema(file.resolveSchema(lastExpression(find)));
}

describe('imports', () => {
  it.each([
    ["import * as z from 'zod';", [['*', 'z']]],
    ["import z from 'zod';", [['*', 'z']]],
    ["import { z as zod } from 'zod';", [['*', 'zod']]],
    ["import { default as zod } from 'zod';", [['*', 'zod']]],
    [
      "import z, { string, number as num, 'boolean' as bool } from 'zod';",
      [
        ['*', 'z'],
        ['string', 'string'],
        ['number', 'num'],
        ['boolean', 'bool'],
      ],
    ],
    ["import * as z from 'zod/mini'; import * as _ from 'lodash';", []],
    [
      "import { type output, string } from 'zod'; import type { infer } from 'zod';",
      [['string', 'string']],
    ],
  ])('reads %s', (code, expected) => {
    expect(importsOf(read(code).file)).toStrictEqual(expected);
  });

  it('keeps the type-only imports on request', () => {
    const code = "import { type output, string } from 'zod'; import type { infer } from 'zod';";
    expect(importsOf(read(code, { includeTypes: true }).file).map(([name]) => name)).toStrictEqual([
      'output',
      'string',
      'infer',
    ]);
  });

  it.each([
    ["import * as z from '~/lib/zod';", [['*', 'z']]],
    ["import { string as s } from '~/lib/zod';", [['string', 's']]],
    ["import { createRoute, z as zod } from '@hono/zod-openapi';", [['*', 'zod']]],
    ["import * as z from '@hono/zod-openapi';", []],
    ["import z from '~/lib/default';", [['*', 'z']]],
    ["import { default as z } from '~/lib/default';", [['*', 'z']]],
    ["import { z } from '~/lib/default';", []],
  ])('reads a configured source: %s', (code, expected) => {
    expect(importsOf(read(code, { settings }).file)).toStrictEqual(expected);
    expect(importsOf(read(code).file)).toStrictEqual([]);
  });

  it('tells which declarations accept a named zod export', () => {
    const { file } = read(
      [
        "import * as a from 'zod';",
        "import * as b from '~/lib/zod';",
        "import { z } from '@hono/zod-openapi';",
      ].join('\n'),
      { settings },
    );
    expect(
      file.imports.map(({ declaration }) => file.acceptsNamedImports(declaration)),
    ).toStrictEqual([true, true, false]);
  });
});

describe('getImport', () => {
  it('finds the import behind a reference, and only there', () => {
    const { file, find } = read("import * as z from 'zod'; z; other;");
    expect(file.getImport(find('ExpressionStatement > Identifier[name="z"]'))).toBe(
      file.imports[0],
    );
    expect(file.getImport(find('Identifier[name="other"]'))).toBeNull();
  });

  it('does not find a shadowed name', () => {
    const { file, find } = read("import * as z from 'zod'; function f(z) { return z; }");
    expect(file.getImport(find('ReturnStatement > Identifier'))).toBeNull();
  });
});

describe('resolveExport', () => {
  it.each([
    ['z.string', 'string'],
    ["z['string']", 'string'],
    ['z.iso.date', 'iso.date'],
    ['num', 'number'],
    ['iso.date', 'iso.date'],
    ['z', null],
    ['z[name]', null],
    ['lodash.map', null],
    ['z.string().min', null],
  ])('%s: %s', (code, expected) => {
    const { file, find } = read(
      `import * as z from 'zod'; import { number as num, iso } from 'zod'; ${code}`,
    );
    expect(file.resolveExport(lastExpression(find))?.name ?? null).toBe(expected);
  });
});

describe('getExportText', () => {
  it.each([
    ["import * as z from 'zod';", 'z.union'],
    ["import { union as or } from 'zod';", 'or'],
    ["import { string } from 'zod';", null],
  ])('%s: %s', (imports, expected) => {
    const { file, find } = read(`${imports} at`);
    expect(file.getExportText('union', lastExpression(find), file.imports[0])).toBe(expected);
  });

  it('writes it from the module of a known import', () => {
    const { file, find } = read("import * as z3 from 'zod/v3'; import * as z from 'zod'; at");
    expect(file.getExportText('union', lastExpression(find), file.imports[1])).toBe('z.union');
  });

  it('keeps the style of a known import', () => {
    const { file } = read(
      "import * as z from 'zod'; import { union as or, string } from 'zod'; at",
    );
    const [namespace, , string] = file.imports;
    expect(file.getExportText('union', namespace.declaration, namespace)).toBe('z.union');
    expect(file.getExportText('union', namespace.declaration, string)).toBe('or');
  });

  it('skips an import shadowed there', () => {
    const { file, find } = read("import * as z from 'zod'; function f(z) { return at; }");
    expect(
      file.getExportText('union', find('ReturnStatement > Identifier'), file.imports[0]),
    ).toBeNull();
  });
});

describe('getChain', () => {
  it.each([
    ['z.string().min(1)', 'string min'],
    ["z['string']()[`min`](1)", 'string min'],
    ['z.iso.date().optional()', 'iso.date optional'],
    ['z.coerce.number().min(1)', 'coerce.number min'],
    ['z.minLength(1)', 'minLength'],
    ['(z.string() as z.ZodString).min(1)', 'string min'],
    ['z.object({}).shape.a.optional()', '? optional'],
    ['z.object({}).shape[key].optional()', '? optional'],
    ['const base = z.string(); base.optional()', 'string optional'],
    ["const base = z.string().meta({ id: 'a' }); base.optional()", 'string meta optional'],
  ])('reads %s', (code, expected) => {
    expect(getChain(code)).toBe(expected);
  });

  it.each([
    ['a parse result', 'z.string().parse(x)'],
    ['a call on a parse result', 'z.string().parse(x).trim()'],
    ['the metadata of a schema', 'z.string().meta()'],
    ['a helper', 'z.toJSONSchema(schema)'],
    ['a helper of a namespace', 'z.locales.en()'],
    ['a computed factory', 'z[name]()'],
    ['a computed method', 'z.string()[name]()'],
    ['a call of a result', 'z.function().implement(fn)(x)'],
    ['another function', 'makeSchema()'],
    ['an unknown receiver', 'other.optional()'],
    ['a global', 'parseInt(x)'],
  ])('is null for %s: %s', (_, code) => {
    expect(getChain(code)).toBeNull();
  });

  it('is null for a node that is not a call', () => {
    const { file, find } = read(`${IMPORTS} z`);
    expect(file.getChain(lastExpression(find))).toBeNull();
  });

  it('carries the export name of a named import, without a member', () => {
    const { file, find } = read("import { string as finite } from 'zod'; finite().optional()");
    const schema = file.getChain(find(LAST_CALL));
    expect(describeSchema(schema)).toBe('string optional');
    expect(schema?.calls.map(({ member }) => member !== null)).toStrictEqual([false, true]);
  });

  it('has no member for a computed name', () => {
    const { schema } = readSchema("z['string']().min(1)");
    expect(schema.calls.map(({ member }) => member !== null)).toStrictEqual([false, true]);
  });

  it('follows each variable, and names the last', () => {
    const { schema } = readSchema(
      'const a = z.string().min(5); const b = a as z.ZodString; const c = b.trim(); c.max(3)',
    );
    expect(describeSchema(schema)).toBe('string min trim max');
    expect(schema.binding?.name).toBe('c');
    expect(schema.ownStart).toBe(3);
  });

  it('reads a call once', () => {
    const { file, schema } = readSchema('z.string().min(1)');
    expect(file.getChain(schema.node)).toBe(schema);
  });
});

describe('getChain on another module', () => {
  it.each([
    ['imported.optional().default(1)', '? optional default'],
    ['imported.shape["id"].nullable()', '? nullable'],
    ['ns.user.optional()', '? optional'],
    ['(imported as z.ZodString).min(1)', '? min'],
    ["imported.openapi({ example: 'x' })", '? openapi'],
    ['const base = imported.optional(); base.nullable()', '? optional nullable'],
    ['const base = imported; base.optional()', '? optional'],
  ])('reads %s by its method names', (code, expected) => {
    expect(getChain(code)).toBe(expected);
  });

  it.each([
    'imported()',
    'makeSchema().optional()',
    'ns.optional()',
    'imported.uuid()',
    'imported.number.int()',
    'imported.parse(x).optional()',
    'imported[key]()',
    'const loop = loop.optional(); loop.nullable()',
    'const { user } = imported; user.optional()',
    'let base = imported; base = other; base.optional()',
    '[imported].optional()',
  ])('is null for %s', (code) => {
    expect(getChain(code)).toBeNull();
  });
});

describe('resolveSchema', () => {
  it.each([
    ['z.string().optional()', 'string optional'],
    ['const base = z.string(); base', 'string'],
    ['let base = z.string(); base', 'string'],
    ['const base = z.string(); (base satisfies unknown)', 'string'],
    ['const base = z.object({}).shape.a.optional(); base', '? optional'],
  ])('resolves %s', (code, expected) => {
    expect(resolveSchema(code)).toBe(expected);
  });

  it.each([
    ['a check', 'z.minLength(1)'],
    ["another module's import", 'imported.optional()'],
    ['a property of a schema', 'z.object({}).shape.a'],
    ['a variable holding a property', 'const a = z.object({}).shape.a; a'],
    ['a parse result', 'const parsed = z.string().parse(x); parsed'],
    ['a reassigned variable', 'let a = z.string(); a = z.number(); a'],
    ['an uninitialized variable', 'let a; a'],
    ['a destructured variable', 'const { shape } = z.object({}); shape'],
    ['a redeclared variable', 'var a = z.string(); var a = z.string(); a'],
    ['a parameter', 'function f(a) {} a'],
    ['a cycle', 'const a = a.optional(); a'],
    ['a variable set to itself', 'const a = a; a'],
    ['a longer cycle', 'const a = b.optional(); const b = a.nullable(); a'],
  ])('is null for %s: %s', (_, code) => {
    expect(resolveSchema(code)).toBeNull();
  });
});

describe('isSchemaOrProperty', () => {
  it.each([
    ['z.string()', true],
    ['z.object({}).shape[key]', true],
    ['const user = z.object({}); user.shape.name', true],
    ['z.string().parse(x).name', false],
    ['imported.shape.name', false],
    ['z.string', false],
  ])('%s: %s', (code, expected) => {
    const { file, find } = read(`${IMPORTS}\n${code}`);
    expect(file.isSchemaOrProperty(lastExpression(find))).toBe(expected);
  });
});

/** The schemas visited over `code`. */
function visit(
  code: string,
  options: Omit<Parameters<ZodFile['visitSchemas']>[0], 'onSchema'> = {},
): Array<string | null> {
  const { file, findAll } = read(`${IMPORTS}\n${code}`);
  const seen: Array<string | null> = [];
  const visitor: RuleListener = file.visitSchemas({
    ...options,
    onSchema: (schema) => {
      seen.push(describeSchema(schema));
    },
  });
  for (const call of findAll<Call>('CallExpression')) {
    visitor.CallExpression?.(call);
  }
  return seen;
}

describe('visitSchemas', () => {
  it.each([
    ['z.string().min(1); lodash.map()', ['string min']],
    ['z.array(z.string().min(1))', ['array', 'string min']],
    ['(z.string() as z.ZodString).min(1)', ['string min']],
    // each run is visited, where the chain stops giving schemas
    ['z.string().min(1).parse(x).trim()', ['string min']],
    ['z.object({}).partial().shape.a.optional()', ['? optional', 'object partial']],
    // a property shares no call with the variable
    ['const user = z.object({}); user.shape.a.optional()', ['object', '? optional']],
    ['function f(z) { z.string(); }', []],
  ])('visits each schema of %s once', (code, expected) => {
    expect(visit(code)).toStrictEqual(expected);
  });

  it('filters on one factory or a list', () => {
    const code = 'z.string(); z.coerce.string(); z.number()';
    expect(visit(code, { factory: 'string' })).toStrictEqual(['string']);
    expect(visit(code, { factory: ['coerce.string', 'number'] })).toStrictEqual([
      'coerce.string',
      'number',
    ]);
    expect(visit(`${code}.def.a.min(1)`, { factory: null })).toStrictEqual(['? min']);
  });

  it('visits a local or imported chain only on request', () => {
    const code = 'const base = z.string(); base.optional(); imported.nullable()';
    expect(visit(code)).toStrictEqual(['string']);
    expect(visit(code, { localSchemas: true })).toStrictEqual(['string', 'string optional']);
    expect(visit(code, { importedSchemas: true })).toStrictEqual(['string', '? nullable']);
  });

  it('is empty without a zod import', () => {
    const { file } = read("import { imported } from './schemas.js'; imported.optional()");
    expect(
      file.visitSchemas({ localSchemas: true, importedSchemas: true, onSchema: () => {} }),
    ).toStrictEqual({});
  });
});

describe('ZodImportScope.read', () => {
  it('shares one file per source, settings and kind of import', () => {
    const { sourceCode } = read("import * as z from 'zod';");
    const context = { settings: {}, sourceCode };
    const file = zodImportScope.read(context);

    expect(zodImportScope.read(context)).toBe(file);
    expect(zodImportScope.read(context, { includeTypes: true })).not.toBe(file);
    expect(zodImportScope.read({ settings, sourceCode })).not.toBe(file);
    expect(zodMiniImportScope.read(context)).not.toBe(file);
  });

  it('reads again when one `sourceCode` object moves to another file', () => {
    const scope = new ZodImportScope('zod', ['zod']);
    const first = read("import * as z from 'zod';").sourceCode;
    const second = read("import { string } from 'zod';").sourceCode;
    let current = first;
    // As Oxlint does.
    const sourceCode: SourceCode = new Proxy({} as SourceCode, {
      get: (_, key) => Reflect.get(current, key) as unknown,
    });
    const context = { settings: {}, sourceCode };

    expect(importsOf(scope.read(context))).toStrictEqual([['*', 'z']]);
    current = second;
    expect(importsOf(scope.read(context))).toStrictEqual([['string', 'string']]);
  });
});
