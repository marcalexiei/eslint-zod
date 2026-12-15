import { describe, expect, it } from 'vitest';

import { zodImportScope } from '../zod-import-scope.js';

import { buildConsistentImportSourceCreate } from './consistent-import-source.js';

function create(sources: Array<string>, settings: object): () => void {
  return () => {
    const rule = buildConsistentImportSourceCreate(zodImportScope);
    rule({ settings } as unknown as Parameters<typeof rule>[0], [{ sources }]);
  };
}

describe('buildConsistentImportSourceCreate', () => {
  it('throws on a source neither built in nor configured', () => {
    expect(create(['~/lib/zod'], {})).toThrow(
      'eslint-plugin-zod: `sources` lists "~/lib/zod", which is not one of "zod", "zod/v4", "zod/v3".' +
        ' A module re-exporting Zod must first be added to `settings.zod.importSources`.',
    );
  });

  it('throws on a source configured for another plugin', () => {
    expect(create(['~/lib/zod'], { 'zod-mini': { importSources: ['~/lib/zod'] } })).toThrow(
      'lists "~/lib/zod", which is not one of "zod", "zod/v4", "zod/v3".',
    );
  });
});
