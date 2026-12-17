import { createPluginConfig, indexRulesByName } from '@eslint-zod/utils';
import type { CompatibleConfig, CompatiblePlugin } from '@eslint-zod/utils';
import type { ESLint, Linter, Rule } from 'eslint';

import { PLUGIN_NAME, PLUGIN_VERSION } from './meta.js';
import { consistentImport } from './rules/consistent-import.js';
import { consistentSchemaOutputTypeStyle } from './rules/consistent-schema-output-type-style.js';
import { noDuplicateUnionMembers } from './rules/no-duplicate-union-members.js';
import { preferValidate } from './rules/prefer-validate.js';

const eslintPluginZodCore = {
  meta: {
    name: PLUGIN_NAME,
    version: PLUGIN_VERSION,
  },
  rules: indexRulesByName([
    consistentImport,
    consistentSchemaOutputTypeStyle,
    noDuplicateUnionMembers,
    preferValidate,
  ]) as unknown as Record<string, Rule.RuleModule>,
} satisfies ESLint.Plugin as CompatiblePlugin;

// The configs register this same object, so users can register it under the same name.
const plugin = {
  ...eslintPluginZodCore,
  configs: {} as Record<'recommended', CompatibleConfig>,
} satisfies ESLint.Plugin;

plugin.configs.recommended = createPluginConfig(plugin, {
  namespace: 'zod-core',
  name: 'recommended',
  rules: {
    'zod-core/consistent-import': 'error',
    'zod-core/no-duplicate-union-members': 'error',
  } satisfies Linter.RulesRecord,
}) satisfies Linter.Config;

export default plugin;
/**
 * why `satisfies`?
 * @see https://github.com/marcalexiei/eslint-zod/issues/49
 */
