import { describe, expect, it } from 'vitest';

import type { ZodImportScope } from '../zod-import-scope.js';
import { zodImportScope, zodMiniImportScope } from '../zod-import-scope.js';

import { buildConsistentImportSourceCreate } from './consistent-import-source.js';

function create(scope: ZodImportScope, sources: Array<string>, settings: object): () => void {
  return () => {
    const rule = buildConsistentImportSourceCreate(scope);
    rule({ settings } as unknown as Parameters<typeof rule>[0], [{ sources }]);
  };
}

describe.each([
  [zodImportScope, zodMiniImportScope],
  [zodMiniImportScope, zodImportScope],
])('buildConsistentImportSourceCreate($settingsKey)', (scope, other) => {
  const key = scope.settingsKey;

  it('accepts a source configured in settings', () => {
    expect(create(scope, ['~/lib/zod'], { [key]: { importSources: ['~/lib/zod'] } })).not.toThrow();
  });

  it('throws on a source neither built in nor configured', () => {
    expect(create(scope, ['~/lib/zod'], {})).toThrow(
      `eslint-plugin-${key}: "~/lib/zod" is not a Zod import source.` +
        ` Add it to \`settings.${key}.importSources\` to allow it.`,
    );
  });

  it('throws on a source configured for another plugin', () => {
    const settings = { [other.settingsKey]: { importSources: ['~/lib/zod'] } };
    expect(create(scope, ['~/lib/zod'], settings)).toThrow(
      '"~/lib/zod" is not a Zod import source.',
    );
  });
});
