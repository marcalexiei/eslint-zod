import { describe, expect, it } from 'vitest';

import { zodImportScope, zodMiniImportScope } from './zod-import-scope.js';

describe('zodSources', () => {
  it('contains all expected sources', () => {
    expect(zodImportScope.sources).toStrictEqual(['zod', 'zod/v4', 'zod/v3']);
  });

  describe('isAllowed', () => {
    it.each(['zod', 'zod/v4', 'zod/v3'])("returns true for '%s'", (source) => {
      expect(zodImportScope.isAllowed(source)).toBe(true);
    });

    it.each(['zod/mini', 'zod/v4-mini', 'zod-schema', 'lodash', ''])(
      "returns false for '%s'",
      (source) => {
        expect(zodImportScope.isAllowed(source)).toBe(false);
      },
    );
  });
});

describe('zodMiniSources', () => {
  it('contains all expected sources', () => {
    expect(zodMiniImportScope.sources).toStrictEqual(['zod/mini', 'zod/v4-mini']);
  });

  describe('isAllowed', () => {
    it.each(['zod/mini', 'zod/v4-mini'])("returns true for '%s'", (source) => {
      expect(zodMiniImportScope.isAllowed(source)).toBe(true);
    });

    it.each(['zod', 'zod/v4', 'zod/v3', 'lodash', ''])("returns false for '%s'", (source) => {
      expect(zodMiniImportScope.isAllowed(source)).toBe(false);
    });
  });
});

describe('getSources', () => {
  it.each([{}, { zod: {} }, { zod: null }, { zod: { importSources: [] } }])(
    'maps only the built-in sources without entries: %j',
    (settings) => {
      expect([...zodImportScope.getSources(settings)]).toStrictEqual([
        ['zod', null],
        ['zod/v4', null],
        ['zod/v3', null],
      ]);
    },
  );

  it('reads strings as mirrors and objects by their export', () => {
    const settings = {
      'zod-mini': {
        importSources: [
          '~/lib/zod-mini',
          { source: '~/lib/schemas', export: 'z' },
          { source: '#zod-mini' },
        ],
      },
    };
    expect([...zodMiniImportScope.getSources(settings)]).toStrictEqual([
      ['zod/mini', null],
      ['zod/v4-mini', null],
      ['~/lib/zod-mini', null],
      ['~/lib/schemas', 'z'],
      ['#zod-mini', null],
    ]);
  });

  it.each([
    ['zod', 'zod'],
    [{ source: 'zod/v4', export: 'z' }, 'zod/v4'],
  ])('throws on a built-in source: %j', (entry, source) => {
    expect(() => zodImportScope.getSources({ zod: { importSources: [entry] } })).toThrow(
      `eslint-plugin-zod: \`settings.zod.importSources[0]\` is "${source}", which is built in.`,
    );
  });

  it.each(['a', null])('throws when `importSources` is not an array: %j', (importSources) => {
    expect(() => zodImportScope.getSources({ zod: { importSources } })).toThrow(
      'eslint-plugin-zod: `settings.zod.importSources` must be an array.',
    );
  });

  it.each([
    [''],
    [1],
    [null],
    [{}],
    [{ source: '' }],
    [{ source: '~/lib/schemas', export: '' }],
    [{ source: '~/lib/schemas', export: 1 }],
    [{ source: '~/lib/schemas', exports: 'z' }],
    [{ source: '~/lib/schemas', export: '*' }],
  ])('throws on a malformed entry: %j', (entry) => {
    expect(() =>
      zodMiniImportScope.getSources({ 'zod-mini': { importSources: ['~/lib/zod-mini', entry] } }),
    ).toThrow(
      'eslint-plugin-zod-mini: `settings.zod-mini.importSources[1]` must be a module name' +
        ' or `{ source, export }` with non-empty string values and no other key.',
    );
  });

  it('throws on a repeated source', () => {
    expect(() =>
      zodImportScope.getSources({
        zod: { importSources: ['~/lib/zod', { source: '~/lib/zod', export: 'z' }] },
      }),
    ).toThrow('eslint-plugin-zod: `settings.zod.importSources[1]` repeats "~/lib/zod".');
  });
});
