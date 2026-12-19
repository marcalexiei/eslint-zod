import { AST_NODE_TYPES } from '@typescript-eslint/types';

import type { OptionsWithDefaults } from '../create-rule-creator.js';
import { getZodChainedMethodNames } from '../get-zod-chained-method-names.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { ZOD_NON_SCHEMA_PRODUCING_METHODS } from '../zod-non-schema-producing-methods.js';
import { isZodSchemaFactoryCall } from '../zod-schema-factory-names.js';

/** Prepends `before`, capitalizing `name` after a prefix that ends in a letter so the result stays camelCase. */
function addPrefix(before: string, name: string): string {
  return /\p{L}$/u.test(before)
    ? before + name.charAt(0).toUpperCase() + name.slice(1)
    : before + name;
}

export interface ConsistentSchemaVarNameOptions {
  before?: string;
  after?: string;
}

export function buildConsistentSchemaVarNameCreate(
  scope: ZodImportScope,
): (
  context: Readonly<RuleContext<'invalidName', [ConsistentSchemaVarNameOptions]>>,
  options: Readonly<OptionsWithDefaults<[ConsistentSchemaVarNameOptions]>>,
) => RuleListener {
  return function create(context, [{ before, after }]) {
    const { importDeclarationListener, detectZodSchemaRootNode } = scope.createTracker({
      kind: 'value',
      settings: context.settings,
    });

    return {
      ImportDeclaration: importDeclarationListener,
      VariableDeclarator(node): void {
        const initNode = node.init;

        if (initNode?.type !== AST_NODE_TYPES.CallExpression) {
          return;
        }

        const meta = detectZodSchemaRootNode(initNode);

        // Detection accepts any `z.foo()`, so a helper that returns something other than a schema
        // (`z.toJSONSchema(schema)`, `z.registry()`) reaches here too.
        if (!meta || !isZodSchemaFactoryCall(meta)) {
          return;
        }

        // `meta` names property accesses too, so a parse result is seen through `.parse(input).tags.map(fn)`.
        const chainNames = new Set([meta.schemaType, ...getZodChainedMethodNames(meta)]);

        if (ZOD_NON_SCHEMA_PRODUCING_METHODS.some((it) => chainNames.has(it))) {
          return;
        }

        if (node.id.type !== AST_NODE_TYPES.Identifier) {
          return;
        }

        const { name } = node.id;

        const nameLower = name.toLowerCase();
        const matchesBarePrefix = Boolean(before) && nameLower === before.toLowerCase();
        const matchesBareSuffix = Boolean(after) && nameLower === after.toLowerCase();

        if ((!before && matchesBareSuffix) || (!after && matchesBarePrefix)) {
          return;
        }

        const validPrefix = !before || name.startsWith(before);
        const validSuffix = !after || name.endsWith(after);

        if (validPrefix && validSuffix) {
          return;
        }

        const expected =
          matchesBarePrefix || matchesBareSuffix
            ? before + after
            : (validPrefix ? name : addPrefix(before, name)) + (validSuffix ? '' : after);

        context.report({
          node,
          messageId: 'invalidName',
          data: { expected },
        });
      },
    };
  };
}
