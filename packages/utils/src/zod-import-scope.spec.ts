import { describe, expect, it } from 'vitest';

import { zodCoreImportScope, zodImportScope, zodMiniImportScope } from './zod-import-scope.js';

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

describe('settingsKey', () => {
  it('is the plugin name after `eslint-plugin-`', () => {
    expect(zodImportScope.settingsKey).toBe('zod');
    expect(zodMiniImportScope.settingsKey).toBe('zod-mini');
    expect(zodCoreImportScope.settingsKey).toBe('zod-core');
  });
});

describe('getConfiguredSources', () => {
  it.each([{}, { zod: {} }, { zod: null }, { zod: { importSources: [] } }])(
    'is empty without entries: %j',
    (settings) => {
      expect(zodImportScope.getConfiguredSources(settings).size).toBe(0);
    },
  );

  it('reads strings as mirrors and objects by their export', () => {
    const settings = {
      zod: {
        importSources: [
          '~/lib/zod',
          { source: '@hono/zod-openapi', export: 'z' },
          { source: './zod-mirror' },
        ],
      },
    };
    expect([...zodImportScope.getConfiguredSources(settings)]).toStrictEqual([
      ['~/lib/zod', null],
      ['@hono/zod-openapi', 'z'],
      ['./zod-mirror', null],
    ]);
  });

  it('drops sources the scope already has', () => {
    const settings = { zod: { importSources: ['zod', { source: 'zod/v4', export: 'z' }] } };
    expect(zodImportScope.getConfiguredSources(settings).size).toBe(0);
  });

  it('reads only its own plugin key', () => {
    const settings = { zod: { importSources: ['a'] }, 'zod-mini': { importSources: ['b'] } };
    expect([...zodImportScope.getConfiguredSources(settings).keys()]).toStrictEqual(['a']);
    expect([...zodMiniImportScope.getConfiguredSources(settings).keys()]).toStrictEqual(['b']);
    expect(zodCoreImportScope.getConfiguredSources(settings).size).toBe(0);
  });

  it('returns the same map for the same settings object', () => {
    const settings = { zod: { importSources: ['a'] } };
    expect(zodImportScope.getConfiguredSources(settings)).toBe(
      zodImportScope.getConfiguredSources(settings),
    );
  });

  it('throws when `importSources` is not an array', () => {
    expect(() => zodImportScope.getConfiguredSources({ zod: { importSources: 'a' } })).toThrow(
      'eslint-plugin-zod: `settings.zod.importSources` must be an array.',
    );
  });

  it.each([
    [''],
    [1],
    [null],
    [{}],
    [{ source: '' }],
    [{ source: 'a', export: '' }],
    [{ source: 'a', export: 1 }],
    [{ source: 'a', exports: 'z' }],
  ])('throws on a malformed entry: %j', (entry) => {
    expect(() =>
      zodMiniImportScope.getConfiguredSources({ 'zod-mini': { importSources: ['ok', entry] } }),
    ).toThrow('eslint-plugin-zod-mini: `settings.zod-mini.importSources[1]` must be');
  });

  it('throws on a repeated source', () => {
    expect(() =>
      zodImportScope.getConfiguredSources({
        zod: { importSources: ['a', { source: 'a', export: 'z' }] },
      }),
    ).toThrow('eslint-plugin-zod: `settings.zod.importSources[1]` repeats "a".');
  });
});
