import type { KnipConfig } from 'knip';

export default {
  workspaces: {
    'plugins/eslint-plugin-zod': {
      entry: ['eslint-doc-generator.config.ts'],
      // eslint is an optional peer dependency referenced only for `satisfies` type checks
      // in src/index.ts — it doesn't need to be a devDependency
      ignoreDependencies: ['eslint'],
    },
    'plugins/eslint-plugin-zod-mini': {
      entry: ['eslint-doc-generator.config.ts'],
      // eslint is an optional peer dependency referenced only for `satisfies` type checks
      // in src/index.ts — it doesn't need to be a devDependency
      ignoreDependencies: ['eslint'],
    },
    'plugins/eslint-plugin-zod-core': {
      entry: ['eslint-doc-generator.config.ts'],
      // eslint is an optional peer dependency referenced only for `satisfies` type checks
      // in src/index.ts — it doesn't need to be a devDependency
      ignoreDependencies: ['eslint'],
    },
    'packages/tooling': {},
    'packages/utils': {},
    'packages/zod-api': {},
  },
} satisfies KnipConfig;
