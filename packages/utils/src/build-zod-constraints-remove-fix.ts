import { buildZodChainRemoveMethodFix } from './build-zod-chain-remove-method-fix.js';
import type { RuleFix, RuleFixer, SourceCode } from './rule-types.js';
import type { ZodSchemaConstraint } from './zod-schema.js';

/**
 * The fixes removing `constraints` from a chain: a chained one as its method,
 * a check argument as its whole `.check(...)`, which every argument of must then be targeted.
 * Pass each constraint at most once; `null` when a removal is unsafe.
 */
export function buildZodConstraintsRemoveFix(opts: {
  fixer: RuleFixer;
  constraints: ReadonlyArray<ZodSchemaConstraint>;
  sourceCode: Pick<SourceCode, 'getAllComments'>;
}): Array<RuleFix> | null {
  const { fixer, constraints, sourceCode } = opts;

  const partialCheck = constraints.some(
    ({ origin, call }) =>
      origin === 'check-argument' &&
      constraints.filter((it) => it.call === call).length !== call.node.arguments.length,
  );
  if (partialCheck) {
    return null;
  }

  const fixes = [...new Set(constraints.map((it) => it.call))].map((method) =>
    buildZodChainRemoveMethodFix({ fixer, method, sourceCode }),
  );
  return fixes.every((fix) => fix !== null) ? fixes : null;
}
