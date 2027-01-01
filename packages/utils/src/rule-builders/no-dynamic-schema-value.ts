import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { findVariable } from '../find-variable.js';
import { getBindingInitializer, isTypeAssertion } from '../get-binding-initializer.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import type { ZodSchema } from '../zod-schema.js';

type MessageIds = 'dynamicValue';
type Context = Readonly<RuleContext<MessageIds>>;

function unwrapSpread(node: TSESTree.Expression | TSESTree.SpreadElement): TSESTree.Expression {
  return node.type === AST_NODE_TYPES.SpreadElement ? node.argument : node;
}

/**
 * Flags a non-static value passed as an argument anywhere in a zod schema expression —
 * `z.string(getErrorMessage())`, `new Date()`, `this` —
 * the same values `zod-compiler` cannot hoist at build time.
 */
export function buildNoDynamicSchemaValueCreate(
  scope: ZodImportScope,
): (context: Context) => RuleListener {
  return function create(context) {
    const file = scope.read(context);

    /** Identifier definitions being resolved, so `const a = a` cannot recurse forever. */
    const resolving = new Set<TSESTree.Node>();
    /** Whether a call on an import is static, so a schema reused many times is checked once. */
    const importedSchemas = new Map<TSESTree.CallExpression, boolean>();

    // The visitor never reaches the calls on an import, so their arguments are checked here.
    function isStaticSchema(
      { node, calls, source }: ZodSchema,
      isStatic: (value: TSESTree.Expression) => boolean,
    ): boolean {
      if (source) {
        return true;
      }
      const known = importedSchemas.get(node);
      if (known !== undefined) {
        return known;
      }
      // Reached again while it resolves, it is a cycle: `const a = imported.or(a.optional())`.
      importedSchemas.set(node, false);
      const result = calls.every((call) =>
        call.node.arguments.every((it) => isStatic(unwrapSpread(it))),
      );
      importedSchemas.set(node, result);
      return result;
    }

    /**
     * True when every leaf of `node` is a literal, an import binding, or a `const` bound to one —
     * `zod-compiler`'s hoist criterion.
     * A nested schema (`z.object({ a: z.string() })`, a local `base.optional()`) counts as static:
     * the visitor checks its own arguments when it reaches it.
     * So does a schema method on an import (`imported.optional()`), the bet `zod-compiler` makes too.
     */
    function isStaticExpression(node: TSESTree.Node): boolean {
      if (isTypeAssertion(node)) {
        return isStaticExpression(node.expression);
      }
      switch (node.type) {
        case AST_NODE_TYPES.Literal:
        case AST_NODE_TYPES.ArrowFunctionExpression:
        case AST_NODE_TYPES.FunctionExpression:
          return true;

        case AST_NODE_TYPES.TemplateLiteral:
          return node.expressions.every((expression) => isStaticExpression(expression));

        case AST_NODE_TYPES.ArrayExpression:
          return node.elements.every(
            (element) => element === null || isStaticExpression(unwrapSpread(element)),
          );

        case AST_NODE_TYPES.ObjectExpression:
          return node.properties.every((property) =>
            isStaticExpression(
              property.type === AST_NODE_TYPES.SpreadElement ? property.argument : property.value,
            ),
          );

        case AST_NODE_TYPES.UnaryExpression:
          return isStaticExpression(node.argument);

        case AST_NODE_TYPES.ChainExpression:
          return isStaticExpression(node.expression);

        case AST_NODE_TYPES.ConditionalExpression:
          return (
            isStaticExpression(node.test) &&
            isStaticExpression(node.consequent) &&
            isStaticExpression(node.alternate)
          );

        case AST_NODE_TYPES.LogicalExpression:
        case AST_NODE_TYPES.BinaryExpression:
          return (
            node.left.type !== AST_NODE_TYPES.PrivateIdentifier &&
            isStaticExpression(node.left) &&
            isStaticExpression(node.right)
          );

        case AST_NODE_TYPES.Identifier: {
          const variable = findVariable(context.sourceCode.getScope(node), node.name);
          const def = variable?.defs[0];
          // A hoisted declaration is a function literal, exactly like `const f = () => {}`.
          if (def?.type === 'ImportBinding' || def?.type === 'FunctionName') {
            return true;
          }

          const init = getBindingInitializer(variable);
          if (!init || resolving.has(init)) {
            return false;
          }

          resolving.add(init);
          const isStatic = isStaticExpression(init);
          resolving.delete(init);
          return isStatic;
        }

        // `schema.shape`, `config.message`: reading a static value is static.
        case AST_NODE_TYPES.MemberExpression:
          return (
            (!node.computed || isStaticExpression(node.property)) && isStaticExpression(node.object)
          );

        // A check (`z.refine(fn)`) counts as a schema; a parse result or a helper call is a value.
        case AST_NODE_TYPES.CallExpression: {
          const schema = file.getChain(node);
          return schema !== null && isStaticSchema(schema, isStaticExpression);
        }

        default:
          return false;
      }
    }

    return file.visitSchemas({
      // A local schema's calls (`base.extend({…})`) take arguments too.
      localSchemas: true,
      onSchema({ ownCalls }): void {
        for (const { node } of ownCalls) {
          for (const argument of node.arguments) {
            const expression = unwrapSpread(argument);
            if (!isStaticExpression(expression)) {
              context.report({ node: expression, messageId: 'dynamicValue' });
            }
          }
        }
      },
    });
  };
}
