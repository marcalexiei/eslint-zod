import type { TSESTree } from '@typescript-eslint/types';

import { hasCommentInRange } from './has-comment-in-range.js';
import { hasParenthesizedReceiver } from './has-parenthesized-receiver.js';
import type { RuleFix, RuleFixer, SourceCode } from './rule-types.js';
import type { ZodCall } from './zod-schema.js';

/**
 * Remove one method from a chain, e.g. `z.number().min(0).finite()` → `z.number().min(0)`.
 * `null` for a computed name, a parenthesized receiver (`(z.number()).finite()`), or when a comment would be dropped.
 */
export function buildZodChainRemoveMethodFix(opts: {
  fixer: RuleFixer;
  /** A method, never the factory. */
  method: ZodCall;
  sourceCode: Pick<SourceCode, 'getAllComments'>;
}): RuleFix | null {
  const { fixer, method, sourceCode } = opts;
  const { member, node } = method;
  if (!member || hasParenthesizedReceiver(member)) {
    return null;
  }
  const range: TSESTree.Range = [member.object.range[1], node.range[1]];
  return hasCommentInRange(sourceCode, range) ? null : fixer.removeRange(range);
}
