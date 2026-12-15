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
  it('accepts a source configured in settings', () => {
    expect(create(['~/lib/zod'], { zod: { importSources: ['~/lib/zod'] } })).not.toThrow();
  });

  it('throws on a source neither built in nor configured', () => {
    expect(create(['~/lib/zod'], {})).toThrow(
      'eslint-plugin-zod: "~/lib/zod" is not a Zod import source.' +
        ' Add it to `settings.zod.importSources` to allow it.',
    );
  });

  it('throws on a source configured for another plugin', () => {
    expect(create(['~/lib/zod'], { 'zod-mini': { importSources: ['~/lib/zod'] } })).toThrow(
      '"~/lib/zod" is not a Zod import source.',
    );
  });
});
