import {
  hasCommentInRange,
  hasParenthesizedReceiver,
  mayWriteZodDescription,
  mayWriteZodMetadataId,
  zodImportScope,
} from '@eslint-zod/utils';

import { createZodPluginRule } from '../meta.js';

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
    return zodImportScope.read(context).visitSchemas({
      onSchema({ methods }): void {
        const metaMembers = methods.map((method) =>
          method.name === 'meta' ? method.member : null,
        );

        // Trailing `.meta()` calls are fine; the ones before the last other method are not.
        const lastOtherIndex = metaMembers.lastIndexOf(null);
        const misplaced = methods.flatMap((method, index) => {
          const member = metaMembers[index];
          return member && index < lastOtherIndex ? [{ ...method, member }] : [];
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

            // OpenAPI libraries read `.meta()` differently depending on where it is called.
            if (methods.some((method) => method.name === 'openapi')) {
              return null;
            }

            const firstMisplaced = metaMembers.findIndex((member) => member !== null);
            const passed = new Set(
              methods.slice(firstMisplaced, lastOtherIndex + 1).map((method) => method.name),
            );
            // Later writers win, registries are unreadable, and a clone drops an earlier `id`.
            if (
              passed.has('register') ||
              misplaced.some(
                (it) =>
                  mayWriteZodMetadataId(it) ||
                  (passed.has('describe') && mayWriteZodDescription(it)),
              )
            ) {
              return null;
            }

            const source = context.sourceCode;
            // A comment before `.meta` would move with it, away from the code it is about.
            if (
              misplaced.some((it) =>
                hasCommentInRange(source, [it.member.object.range[1], it.member.property.range[0]]),
              )
            ) {
              return null;
            }

            // Moved together and in order, so a later `.meta()` still overrides an earlier one.
            const suffix = misplaced
              .map((it) => source.text.slice(it.member.object.range[1], it.node.range[1]))
              .join('');

            return [
              ...misplaced.map((it) =>
                fixer.removeRange([it.member.object.range[1], it.node.range[1]]),
              ),
              fixer.insertTextAfter(methods[lastOtherIndex].node, suffix),
            ];
          },
        });
      },
    });
  },
});
