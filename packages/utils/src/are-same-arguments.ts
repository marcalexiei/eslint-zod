import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { findVariable } from './find-variable.js';
import { isNeverReassigned, skipTypeAssertions } from './get-binding-initializer.js';
import type { SourceCode } from './rule-types.js';

/** A literal, signed or not, or a template without expressions. */
function isConstantText(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.Literal ||
    (node.type === AST_NODE_TYPES.TemplateLiteral && node.expressions.length === 0) ||
    (node.type === AST_NODE_TYPES.UnaryExpression && isConstantText(node.argument))
  );
}

/**
 * Whether two lists of arguments, written in different places, hold the same values.
 * A property read is not compared, since the object may change in between.
 */
export function areSameArguments(
  leftArguments: ReadonlyArray<TSESTree.Node | null>,
  rightArguments: ReadonlyArray<TSESTree.Node | null>,
  sourceCode: Readonly<SourceCode>,
): boolean {
  const isSame = (first: TSESTree.Node | null, second: TSESTree.Node | null): boolean => {
    const left = first && skipTypeAssertions(first);
    const right = second && skipTypeAssertions(second);
    if (!left || left.type !== right?.type) {
      return false;
    }
    if (left.type === AST_NODE_TYPES.Identifier && right.type === left.type) {
      const variable = findVariable(sourceCode.getScope(left), left.name);
      return (
        variable !== null &&
        variable === findVariable(sourceCode.getScope(right), right.name) &&
        isNeverReassigned(variable)
      );
    }
    if (left.type === AST_NODE_TYPES.ArrayExpression && right.type === left.type) {
      return areSameArguments(left.elements, right.elements, sourceCode);
    }
    if (left.type === AST_NODE_TYPES.ObjectExpression && right.type === left.type) {
      return areSameArguments(left.properties, right.properties, sourceCode);
    }
    if (left.type === AST_NODE_TYPES.Property && right.type === left.type) {
      return (
        !left.computed &&
        !right.computed &&
        sourceCode.getText(left.key) === sourceCode.getText(right.key) &&
        isSame(left.value, right.value)
      );
    }
    return isConstantText(left) && sourceCode.getText(left) === sourceCode.getText(right);
  };
  return (
    leftArguments.length === rightArguments.length &&
    leftArguments.every((it, index) => isSame(it, rightArguments[index]))
  );
}
