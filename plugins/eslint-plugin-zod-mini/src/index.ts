import { createPluginConfig, indexRulesByName } from '@eslint-zod/utils';
import type { CompatibleConfig, CompatiblePlugin } from '@eslint-zod/utils';
import type { ESLint, Linter, Rule } from 'eslint';

import { PLUGIN_NAME, PLUGIN_VERSION } from './meta.js';
import { consistentImportSource } from './rules/consistent-import-source.js';
import { consistentImport } from './rules/consistent-import.js';
import { consistentObjectPropertyKeyStyle } from './rules/consistent-object-property-key-style.js';
import { consistentObjectSchemaType } from './rules/consistent-object-schema-type.js';
import { consistentSchemaOutputTypeStyle } from './rules/consistent-schema-output-type-style.js';
import { consistentSchemaVarName } from './rules/consistent-schema-var-name.js';
import { noAnySchema } from './rules/no-any-schema.js';
import { noCoerceBoolean } from './rules/no-coerce-boolean.js';
import { noConflictingChecks } from './rules/no-conflicting-checks.js';
import { noDuplicateSchemaMethods } from './rules/no-duplicate-schema-methods.js';
import { noDuplicateUnionMembers } from './rules/no-duplicate-union-members.js';
import { noDynamicSchemaValue } from './rules/no-dynamic-schema-value.js';
import { noEmptyCustomSchema } from './rules/no-empty-custom-schema.js';
import { noFunctionScopedSchema } from './rules/no-function-scoped-schema.js';
import { noNativeEnum } from './rules/no-native-enum.js';
import { noPromiseSchema } from './rules/no-promise-schema.js';
import { noReshapeOnRefinedObject } from './rules/no-reshape-on-refined-object.js';
import { noThrowInRefine } from './rules/no-throw-in-refine.js';
import { noTransformInRecordKey } from './rules/no-transform-in-record-key.js';
import { noUnknownSchema } from './rules/no-unknown-schema.js';
import { noUnnecessaryReadonly } from './rules/no-unnecessary-readonly.js';
import { preferEnumOverLiteralUnion } from './rules/prefer-enum-over-literal-union.js';
import { preferMapSetSizeOverMinMax } from './rules/prefer-map-set-size-over-min-max.js';
import { preferMeta } from './rules/prefer-meta.js';
import { preferNullish } from './rules/prefer-nullish.js';
import { preferStringLengthOverMinMax } from './rules/prefer-string-length-over-min-max.js';
import { preferTupleOverArrayLength } from './rules/prefer-tuple-over-array-length.js';
import { preferValidate } from './rules/prefer-validate.js';
import { requireBrandTypeParameter } from './rules/require-brand-type-parameter.js';
import { requireErrorMessage } from './rules/require-error-message.js';
import { schemaErrorPropertyStyle } from './rules/schema-error-property-style.js';

const eslintPluginZodMini = {
  meta: {
    name: PLUGIN_NAME,
    version: PLUGIN_VERSION,
  },
  rules: indexRulesByName([
    consistentImport,
    consistentImportSource,
    consistentObjectPropertyKeyStyle,
    consistentObjectSchemaType,
    consistentSchemaOutputTypeStyle,
    consistentSchemaVarName,
    noAnySchema,
    noCoerceBoolean,
    noConflictingChecks,
    noDuplicateSchemaMethods,
    noDuplicateUnionMembers,
    noDynamicSchemaValue,
    noEmptyCustomSchema,
    noFunctionScopedSchema,
    noNativeEnum,
    noPromiseSchema,
    noReshapeOnRefinedObject,
    noThrowInRefine,
    noTransformInRecordKey,
    noUnknownSchema,
    noUnnecessaryReadonly,
    preferEnumOverLiteralUnion,
    preferMapSetSizeOverMinMax,
    preferMeta,
    preferNullish,
    preferStringLengthOverMinMax,
    preferTupleOverArrayLength,
    preferValidate,
    requireBrandTypeParameter,
    requireErrorMessage,
    schemaErrorPropertyStyle,
  ]) as unknown as Record<string, Rule.RuleModule>,
} satisfies ESLint.Plugin as CompatiblePlugin;

// The configs register this same object, so users can register it under the same name.
const plugin = {
  ...eslintPluginZodMini,
  configs: {} as Record<'recommended' | 'strict' | 'stylistic' | 'all', CompatibleConfig>,
} satisfies ESLint.Plugin;

function createConfig(name: string, rules: CompatibleConfig['rules']): CompatibleConfig {
  return createPluginConfig(plugin, { namespace: 'zod-mini', name, rules }) satisfies Linter.Config;
}

const recommendedRules = {
  'zod-mini/consistent-import': 'error',
  'zod-mini/consistent-schema-var-name': 'error',
  'zod-mini/no-any-schema': 'error',
  'zod-mini/no-coerce-boolean': 'error',
  'zod-mini/no-conflicting-checks': 'error',
  'zod-mini/no-duplicate-schema-methods': 'error',
  'zod-mini/no-duplicate-union-members': 'error',
  'zod-mini/no-empty-custom-schema': 'error',
  'zod-mini/no-native-enum': 'error',
  'zod-mini/no-promise-schema': 'error',
  'zod-mini/no-reshape-on-refined-object': 'error',
  'zod-mini/no-throw-in-refine': 'error',
  'zod-mini/no-transform-in-record-key': 'error',
  'zod-mini/require-brand-type-parameter': 'error',
  'zod-mini/require-error-message': 'error',
} satisfies Linter.RulesRecord;

// `strict` replaces `recommended` rather than layering on it, so it carries its rules.
const strictRules = {
  ...recommendedRules,
  'zod-mini/no-dynamic-schema-value': 'error',
  'zod-mini/no-function-scoped-schema': 'error',
  'zod-mini/no-unknown-schema': 'error',
  'zod-mini/no-unnecessary-readonly': 'error',
} satisfies Linter.RulesRecord;

const stylisticRules = {
  'zod-mini/consistent-import-source': 'error',
  'zod-mini/consistent-object-schema-type': 'error',
  'zod-mini/consistent-schema-output-type-style': 'error',
  'zod-mini/prefer-enum-over-literal-union': 'error',
  'zod-mini/prefer-map-set-size-over-min-max': 'error',
  'zod-mini/prefer-meta': 'error',
  'zod-mini/prefer-nullish': 'error',
  'zod-mini/prefer-string-length-over-min-max': 'error',
  'zod-mini/prefer-tuple-over-array-length': 'error',
  'zod-mini/prefer-validate': 'error',
  'zod-mini/schema-error-property-style': 'error',
} satisfies Linter.RulesRecord;

// Rules no curated config carries.
const allOnlyRules = {
  // a naming convention, which a project picks for itself
  'zod-mini/consistent-object-property-key-style': 'error',
} satisfies Linter.RulesRecord;

Object.assign(plugin.configs, {
  recommended: createConfig('recommended', recommendedRules),
  strict: createConfig('strict', strictRules),
  stylistic: createConfig('stylistic', stylisticRules),
  all: createConfig('all', { ...strictRules, ...stylisticRules, ...allOnlyRules }),
});

export default plugin;
/**
 * why `satisfies`?
 * @see https://github.com/marcalexiei/eslint-zod/issues/49
 */
