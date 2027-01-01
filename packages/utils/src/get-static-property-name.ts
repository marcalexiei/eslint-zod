import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

/**
 * The static name a member or property key writes.
 * `null` for a computed identifier (`obj[validate]`), which is a reference.
 */
export function getStaticPropertyName(
  node: TSESTree.MemberExpression | TSESTree.Property,
): string | null {
  const property = node.type === AST_NODE_TYPES.MemberExpression ? node.property : node.key;
  if (!node.computed && property.type === AST_NODE_TYPES.Identifier) {
    return property.name;
  }
  if (property.type === AST_NODE_TYPES.Literal && typeof property.value === 'string') {
    return property.value;
  }
  if (property.type === AST_NODE_TYPES.TemplateLiteral && property.expressions.length === 0) {
    return property.quasis[0].value.cooked;
  }
  return null;
}

/** The property of an object literal holding `name`: the last one, as it overrides the others. */
export function findStaticProperty(
  object: TSESTree.ObjectExpression,
  name: string,
): TSESTree.Property | undefined {
  return object.properties
    .filter((it) => it.type === AST_NODE_TYPES.Property)
    .findLast((it) => getStaticPropertyName(it) === name);
}
