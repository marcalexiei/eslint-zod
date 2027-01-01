import type { ZodExportName, ZodMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { skipTypeAssertions } from '../get-binding-initializer.js';
import { getStaticPropertyName } from '../get-static-property-name.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { ZOD_MUTATING_CHECK_NAMES } from '../zod-mutating-check-names.js';
import { ZOD_RECORD_FACTORY_NAMES } from '../zod-record-factory-names.js';
import { isZodCheckMethodName } from '../zod-schema.js';

type MessageIds = 'noTransformInRecordKey';

const TRANSFORM_NAMES: ReadonlySet<string> = new Set([
  ...ZOD_MUTATING_CHECK_NAMES,
  'transform' satisfies ZodMethodName & ZodExportName,
]);

/**
 * Builds the `create` function for the `no-transform-in-record-key` rule.
 *
 * Looks for a transform or a mutating check in a `z.record()` key:
 * its factory (`z.transform(fn)`), a chained method in `zod`, or a `.check(...)` argument in `zod/mini`.
 * A key is a schema by position, so a chain on a parameter or a function's result counts too.
 */
export function buildNoTransformInRecordKeyCreate(
  scope: ZodImportScope,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  return function create(context) {
    const file = scope.read(context);

    /** The first transform written in `key`; a variable it continues from is not followed. */
    function findTransform(key: TSESTree.Node | undefined): TSESTree.Node | undefined {
      if (key?.type !== AST_NODE_TYPES.CallExpression) {
        return undefined;
      }
      const { callee } = key;
      const factory = file.resolveExport(callee)?.name;
      const member = !factory && callee.type === AST_NODE_TYPES.MemberExpression ? callee : null;
      const method = member && getStaticPropertyName(member);
      const earlier = member && findTransform(skipTypeAssertions(member.object));
      if (earlier) {
        return earlier;
      }
      if (TRANSFORM_NAMES.has(factory ?? method ?? '')) {
        return key;
      }
      // `z.pipe(z.string(), z.transform(fn))`, `.check(z.trim())`
      if (factory !== 'pipe' && !(method && isZodCheckMethodName(method))) {
        return undefined;
      }
      for (const argument of key.arguments) {
        const found = findTransform(argument);
        if (found) {
          return found;
        }
      }
      return undefined;
    }

    return file.visitSchemas({
      factory: ZOD_RECORD_FACTORY_NAMES,
      onSchema({ factoryCall }): void {
        const node = findTransform(factoryCall.node.arguments.at(0));
        if (node) {
          context.report({ node, messageId: 'noTransformInRecordKey' });
        }
      },
    });
  };
}
