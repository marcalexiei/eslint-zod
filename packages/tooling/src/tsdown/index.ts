import type { UserConfig } from 'tsdown';
import { defineConfig } from 'tsdown';

// re-exported so each package's inferred default export can name it
export type { UserConfig } from 'tsdown';

/**
 * tsdown config shared by every published package: ESM-only, unbundled,
 * `src/index.ts` as the only entry unless the caller overrides it.
 * `target` is left unset — tsdown derives it from each package's `engines.node`.
 */
export function definePluginTsdownConfig(overrides?: UserConfig): UserConfig {
  return defineConfig({
    entry: ['src/index.ts'],
    format: ['esm'],
    // build mode emits the referenced packages first, or their imported types become `any`
    dts: { tsc: { build: true } },
    clean: true,
    outDir: 'dist',
    unbundle: true,
    ...overrides,
  });
}
