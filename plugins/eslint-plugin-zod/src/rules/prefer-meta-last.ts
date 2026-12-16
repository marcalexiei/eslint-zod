import {
  ZOD_NON_SCHEMA_PRODUCING_METHODS,
  getZodMetadataKeys,
  hasCommentInRange,
  hasParenthesizedReceiver,
  isZodMetadataWritingMethod,
  zodImportScope,
} from '@eslint-zod/utils';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { createZodPluginRule } from '../meta.js';

interface Call {
  name: string;
  node: TSESTree.CallExpression;
}

/**
 * Whether `.meta()` calls can move past other metadata writers.
 * A clone drops an earlier `id`, and shared keys change hands, so keys that cannot be read block the move.
 * zod-to-openapi keeps a `.meta()` `title` only on the instance `.openapi()` returns, so its place matters.
 */
function canMovePast(
  metas: ReadonlyArray<Call>,
  writers: ReadonlyArray<Call>,
  chain: ReadonlyArray<Call>,
): boolean {
  const read = metas.map((meta) => getZodMetadataKeys(meta));
  const moved = read.filter((keys) => keys !== null);
  if (moved.length < read.length || moved.some((keys) => keys.has('id'))) {
    return false;
  }
  if (
    chain.some((c) => c.name === 'openapi') &&
    chain.some((c) => c.name === 'meta' && getZodMetadataKeys(c)?.has('title') !== false)
  ) {
    return false;
  }
  return writers.every((writer) => {
    const keys = getZodMetadataKeys(writer);
    return keys !== null && moved.every((meta) => ![...keys].some((key) => meta.has(key)));
  });
}

export const preferMetaLast = createZodPluginRule({
  name: 'prefer-meta-last',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Enforce `.meta()` as last method',
    },
    fixable: 'code',
    messages: {
      metaNotLast: 'The `.meta()` methods should be the last one called',
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const { createSchemaVisitor, collectZodChainMethods } = zodImportScope.createTracker({
      kind: 'value',
      settings: context.settings,
    });

    return createSchemaVisitor({
      onSchema(node): void {
        const fullChain = collectZodChainMethods(node);

        // `.parse(x)` and its kin end the schema: what follows is not a schema method.
        const end = fullChain.findIndex(
          (c, index) => index > 0 && ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(c.name),
        );
        const chain = end === -1 ? fullChain : fullChain.slice(0, end);

        // A `meta` called bare or on the namespace is a factory, not the `.meta()` method.
        const metaMembers = chain.map((c) =>
          c.name === 'meta' && c.member?.object.type !== AST_NODE_TYPES.Identifier
            ? c.member
            : null,
        );

        // Trailing `.meta()` calls are fine; the ones before the last other method are not.
        const lastOtherIndex = metaMembers.lastIndexOf(null);
        const misplaced = chain.flatMap((c, index) => {
          const member = metaMembers[index];
          return member && index < lastOtherIndex ? [{ ...c, member }] : [];
        });
        if (misplaced.length === 0) {
          return;
        }

        context.report({
          node: misplaced[0].member.property,
          messageId: 'metaNotLast',
          fix(fixer) {
            // Cutting at the receiver's end would leave a closing parenthesis behind.
            if (misplaced.some((it) => hasParenthesizedReceiver(it.member))) {
              return null;
            }

            const firstMisplaced = metaMembers.findIndex((member) => member !== null);
            const writers = chain
              .slice(firstMisplaced, lastOtherIndex + 1)
              .filter((c) => c.name !== 'meta' && isZodMetadataWritingMethod(c.name));
            if (!canMovePast(misplaced, writers, chain)) {
              return null;
            }

            const source = context.sourceCode;
            // The text between the receiver and `.meta` is dropped by the move.
            if (
              misplaced.some((it) =>
                hasCommentInRange(source, [it.member.object.range[1], it.member.property.range[0]]),
              )
            ) {
              return null;
            }

            // Moved together and in order, so a later `.meta()` still overrides an earlier one.
            const suffix = misplaced
              .map((it) => source.getText(it.node).slice(source.getText(it.member.object).length))
              .join('');

            return [
              ...misplaced.map((it) =>
                fixer.removeRange([it.member.object.range[1], it.node.range[1]]),
              ),
              fixer.insertTextAfterRange(chain[lastOtherIndex].node.range, suffix),
            ];
          },
        });
      },
    });
  },
});
