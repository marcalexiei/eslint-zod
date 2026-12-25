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
    // `typescript` is TypeScript 6 here, which typescript-eslint needs
    // eslint-disable-next-line n/no-unsupported-features/node-builtins -- tsdown never runs on Node 20
    dts: { generator: 'tsgo', tsgo: { moduleUrl: import.meta.resolve('@typescript/native') } },
    clean: true,
    outDir: 'dist',
    unbundle: true,
    ...overrides,
  });
}
