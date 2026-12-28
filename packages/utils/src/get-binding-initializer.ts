import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { findVariable } from './find-variable.js';
import type { ScopeVariable, SourceCode } from './rule-types.js';

/** Saves scanning every reference of a variable at each of its uses. */
const initializerCache = new WeakMap<ScopeVariable, TSESTree.Expression | null>();

/** Whether every write to `variable` is its declaration. */
function isNeverReassigned(variable: ScopeVariable): boolean {
  return variable.references.every((it) => !it.isWrite() || it.init);
}

function findBindingInitializer(variable: ScopeVariable): TSESTree.Expression | null {
  // More than one definition means the binding is re-declared; a type of the same name holds no value.
  const definitions = variable.defs.filter((it) => it.type !== 'Type');
  if (definitions.length !== 1) {
    return null;
  }
  const [definition] = definitions;
  if (definition.type !== 'Variable' || definition.node.id.type !== AST_NODE_TYPES.Identifier) {
    return null;
  }
  return isNeverReassigned(variable) ? definition.node.init : null;
}

/** The initializer of a variable declared once and never reassigned, which is its value wherever it is read. */
export function getBindingInitializer(variable: ScopeVariable | null): TSESTree.Expression | null {
  if (!variable) {
    return null;
  }
  let initializer = initializerCache.get(variable);
  if (initializer === undefined) {
    initializer = findBindingInitializer(variable);
    initializerCache.set(variable, initializer);
  }
  return initializer;
}

/** Whether `node` is an `as`, `satisfies` or `!`, none of which changes the value. */
export function isTypeAssertion(
  node: TSESTree.Node,
): node is TSESTree.TSAsExpression | TSESTree.TSSatisfiesExpression | TSESTree.TSNonNullExpression {
  return (
    node.type === AST_NODE_TYPES.TSAsExpression ||
    node.type === AST_NODE_TYPES.TSSatisfiesExpression ||
    node.type === AST_NODE_TYPES.TSNonNullExpression
  );
}

/** `node` without the type assertions around it, per {@link isTypeAssertion}. */
export function skipTypeAssertions(node: TSESTree.Expression): TSESTree.Expression;
export function skipTypeAssertions(node: TSESTree.Node): TSESTree.Node;
export function skipTypeAssertions(node: TSESTree.Node): TSESTree.Node {
  let current = node;
  while (isTypeAssertion(current)) {
    current = current.expression;
  }
  return current;
}

/** The value `identifier` holds where it is read, per {@link getBindingInitializer}, assertions skipped. */
export function getIdentifierValue(
  sourceCode: Readonly<SourceCode>,
  identifier: TSESTree.Identifier,
): TSESTree.Expression | null {
  const init = getBindingInitializer(
    findVariable(sourceCode.getScope(identifier), identifier.name),
  );
  return init && skipTypeAssertions(init);
}

/** `value` followed through every variable it names, per {@link getIdentifierValue}; `null` on a cycle. */
export function followIdentifierValue(
  sourceCode: Readonly<SourceCode>,
  value: TSESTree.Expression | null,
): TSESTree.Expression | null {
  const seen = new Set<TSESTree.Node>();
  let current = value;
  while (current?.type === AST_NODE_TYPES.Identifier) {
    if (seen.has(current)) {
      return null;
    }
    seen.add(current);
    current = getIdentifierValue(sourceCode, current);
  }
  return current;
}

/** The value of a call argument, an identifier followed per {@link getIdentifierValue}; `null` for a spread. */
export function getArgumentValue(
  sourceCode: Readonly<SourceCode>,
  argument: TSESTree.CallExpressionArgument | undefined,
): TSESTree.Expression | null {
  if (!argument || argument.type === AST_NODE_TYPES.SpreadElement) {
    return null;
  }
  const value = skipTypeAssertions(argument);
  return value.type === AST_NODE_TYPES.Identifier ? getIdentifierValue(sourceCode, value) : value;
}

/** {@link getArgumentValue} followed through every variable it names, per {@link followIdentifierValue}. */
export function followArgumentValue(
  sourceCode: Readonly<SourceCode>,
  argument: TSESTree.CallExpressionArgument | undefined,
): TSESTree.Expression | null {
  return followIdentifierValue(sourceCode, getArgumentValue(sourceCode, argument));
}

export { isNeverReassigned };
