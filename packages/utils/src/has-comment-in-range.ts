import type { TSESTree } from '@typescript-eslint/types';

import type { SourceCode } from './rule-types.js';

/**
 * Whether a comment sits inside `range`.
 * A fixer that removes or rewrites the range would drop it, so callers withhold the fix instead.
 */
export function hasCommentInRange(
  sourceCode: Pick<SourceCode, 'getAllComments'>,
  range: TSESTree.Range,
  kept: ReadonlyArray<TSESTree.Node> = [],
): boolean {
  const isInside = (inner: TSESTree.Range, [start, end]: TSESTree.Range): boolean =>
    inner[0] >= start && inner[1] <= end;
  return sourceCode
    .getAllComments()
    .some(
      (it) => isInside(it.range, range) && !kept.some((node) => isInside(it.range, node.range)),
    );
}
