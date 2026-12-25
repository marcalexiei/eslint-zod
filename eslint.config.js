import path from 'node:path';

import configBase, { disableMaxStatementsConfig } from '@marcalexiei/eslint-config/base';
import configTS from '@marcalexiei/eslint-config/typescript';
import configVitest from '@marcalexiei/eslint-config/vitest';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import {
  createTypeScriptImportResolver,
  defaultConditionNames,
} from 'eslint-import-resolver-typescript';
import pluginEslintPlugin from 'eslint-plugin-eslint-plugin';
import pluginEslintNode from 'eslint-plugin-n';

export default defineConfig(
  includeIgnoreFile([path.resolve('.gitignore')]),
  {
    ...configBase,
    rules: {
      ...configBase.rules,
      'no-continue': 'off',
      // `import.meta.dirname` is still experimental on Node 20
      'unicorn/prefer-import-meta-properties': 'off',
      // bigint literals need an ES2020 target
      'unicorn/prefer-bigint-literals': 'off',
      // a fixer's guard clauses read better as commented `if` conditions
      'unicorn/prefer-ternary': ['error', 'only-single-line'],
    },
  },
  disableMaxStatementsConfig,
  {
    ...configTS,
    rules: {
      ...configTS.rules,
      '@typescript-eslint/naming-convention': [
        ...configTS.rules['@typescript-eslint/naming-convention'],
        // for rules listeners
        {
          selector: ['objectLiteralProperty', 'objectLiteralMethod'],
          format: ['camelCase', 'PascalCase'],
        },
        // path-like keys in config files (e.g. knip workspaces)
        {
          selector: 'objectLiteralProperty',
          modifiers: ['requiresQuotes'],
          format: null,
        },
      ],
    },
  },
  {
    // Published code must load without `eslint` or typescript-eslint installed.
    files: ['packages/utils/src/**/*.ts', 'plugins/*/src/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'eslint',
              allowTypeImports: true,
              message: '`eslint` is an optional peer: import types only.',
            },
          ],
          patterns: [
            {
              regex: '^@typescript-eslint/(?!types$)',
              message:
                'Use the rule types exported by `@eslint-zod/utils`, and `@typescript-eslint/types` for the AST.',
            },
          ],
        },
      ],
    },
  },
  {
    ...configVitest,
    // `prefer-describe-function-title` reports the names of constants without type information
    settings: { ...configVitest.settings, vitest: { typecheck: true } },
    rules: {
      ...configVitest.rules,
      'vitest/require-hook': [
        'error',
        { allowedFunctionCalls: ['ruleTester.run', 'jsRuleTester.run'] },
      ],
    },
  },
  {
    // the plugin entry imports every rule
    files: ['plugins/*/src/index.ts'],
    rules: {
      'import-x/max-dependencies': 'off',
    },
  },
  {
    ...pluginEslintPlugin.configs.recommended,
    rules: {
      ...pluginEslintPlugin.configs.recommended.rules,
      // handled by `createRuleCreator`
      'eslint-plugin/require-meta-default-options': 'off',
    },
  },
  {
    ...pluginEslintNode.configs['flat/recommended-module'],
    rules: {
      ...pluginEslintNode.configs['flat/recommended-module'].rules,
      'n/no-missing-import': 'off', // import plugin already handles this
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: { EXPERIMENTAL_backend: 'tsgo' },
        // until the fix is released: https://github.com/typescript-eslint/typescript-eslint/pull/13393
        lib: ['esnext'],
      },
    },
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({
          conditionNames: ['@eslint-zod/source', ...defaultConditionNames],
        }),
      ],
    },
    rules: {
      'import-x/no-extraneous-dependencies': [
        'error',
        {
          packageDir: [
            '.',
            './plugins/eslint-plugin-zod',
            './plugins/eslint-plugin-zod-mini',
            './plugins/eslint-plugin-zod-core',
            './packages/tooling',
            './packages/utils',
          ],
        },
      ],
    },
  },
);
