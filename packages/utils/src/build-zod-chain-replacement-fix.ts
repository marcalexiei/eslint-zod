import { buildZodChainRemoveMethodFix } from './build-zod-chain-remove-method-fix.js';
import { hasCommentInRange } from './has-comment-in-range.js';
import { hasParenthesizedReceiver } from './has-parenthesized-receiver.js';
import type { RuleFix, RuleFixer, SourceCode } from './rule-types.js';
import type { ZodCall, ZodSchema } from './zod-schema.js';

/**
 * Replaces a chain from its factory to `method` with a top-level call, keeping the methods in between:
 * `z.number().min(1).int()` → `z.int().min(1)`.
 * `null` on a named import, a computed name, a parenthesized receiver, or when a comment would be dropped.
 */
export function buildZodChainReplacementFix(opts: {
  sourceCode: SourceCode;
  fixer: RuleFixer;
  schema: Pick<ZodSchema, 'factoryCall' | 'methods'>;
  method: ZodCall;
  factoryName: string;
}): Array<RuleFix> | null {
  const { sourceCode, fixer, schema, method, factoryName } = opts;
  const { factoryCall, methods } = schema;
  const replaced = methods.slice(0, methods.indexOf(method) + 1);
  if (
    !factoryCall?.member ||
    replaced.some(({ member }) => !member || hasParenthesizedReceiver(member)) ||
    hasCommentInRange(sourceCode, [factoryCall.node.range[0], method.node.range[1]])
  ) {
    return null;
  }

  const removeFix = buildZodChainRemoveMethodFix({ fixer, method, sourceCode });
  const namespace = sourceCode.getText(factoryCall.member.object);
  const args = method.node.arguments.map((arg) => sourceCode.getText(arg)).join(', ');
  return (
    removeFix && [
      fixer.replaceText(factoryCall.node, `${namespace}.${factoryName}(${args})`),
      removeFix,
    ]
  );
}
