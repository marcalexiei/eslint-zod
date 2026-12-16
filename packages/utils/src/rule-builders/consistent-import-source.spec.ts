import { describe, expect, it } from 'vitest';

import { zodImportScope, zodMiniImportScope } from '../zod-import-scope.js';
import type { ZodImportScope } from '../zod-import-scope.js';

import { buildConsistentImportSourceCreate } from './consistent-import-source.js';

function create(scope: ZodImportScope, sources: Array<string>, settings: object): () => void {
  return () => {
    const rule = buildConsistentImportSourceCreate(scope);
    rule({ settings } as unknown as Parameters<typeof rule>[0], [{ sources }]);
  };
}

describe('buildConsistentImportSourceCreate', () => {
  it('throws on a source neither built in nor configured', () => {
    expect(create(zodImportScope, ['~/lib/zod'], {})).toThrow(
      'eslint-plugin-zod: `sources` lists "~/lib/zod", which is not one of "zod", "zod/v4", "zod/v3".' +
        ' A module re-exporting Zod must first be added to `settings.zod.importSources`.',
    );
  });

  it('throws on a mistyped source, listing the configured ones', () => {
    const settings = { zod: { importSources: ['~/lib/zod'] } };
    expect(create(zodImportScope, ['~/lib/zdo'], settings)).toThrow(
      '`sources` lists "~/lib/zdo", which is not one of "zod", "zod/v4", "zod/v3", "~/lib/zod".',
    );
  });

  it('throws on a source configured for another plugin, naming its own key', () => {
    const settings = { zod: { importSources: ['~/lib/zod-mini'] } };
    expect(create(zodMiniImportScope, ['~/lib/zod-mini'], settings)).toThrow(
      'eslint-plugin-zod-mini: `sources` lists "~/lib/zod-mini", which is not one of "zod/mini", "zod/v4-mini".' +
        ' A module re-exporting Zod must first be added to `settings.zod-mini.importSources`.',
    );
  });
});
