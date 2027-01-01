import { AST_NODE_TYPES } from '@typescript-eslint/types';

import type { OptionsWithDefaults } from '../create-rule-creator.js';
import { skipTypeAssertions } from '../get-binding-initializer.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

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
    const file = scope.read(context);
    if (file.imports.length === 0) {
      return {};
    }

    return {
      VariableDeclarator(node): void {
        const schema = node.init && file.getChain(skipTypeAssertions(node.init));
        // A codec is often named after its conversion (`stringToDate`).
        if (!schema?.isProven || schema.binding || schema.factory === 'codec') {
          return;
        }

        if (node.id.type !== AST_NODE_TYPES.Identifier) {
          return;
        }

        const { name } = node.id;
        const nameLower = name.toLowerCase();
        const matchesBarePrefix = nameLower === before.toLowerCase();
        const matchesBareSuffix = nameLower === after.toLowerCase();
        const validPrefix = name.startsWith(before);
        const validSuffix = name.endsWith(after);

        if (
          (validPrefix && validSuffix) ||
          (!before && matchesBareSuffix) ||
          (!after && matchesBarePrefix)
        ) {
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
