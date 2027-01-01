import type { ZodExportName, ZodMethodName } from '@eslint-zod/zod-api';

import { ZOD_MUTATING_CHECK_NAMES } from './zod-mutating-check-names.js';
import { isZodCheckMethodName } from './zod-schema.js';
import type { ZodSchema, ZodSchemaConstraint } from './zod-schema.js';

/** Checks whose callback may rewrite the value. */
const CALLBACK_CHECK_NAMES: ReadonlySet<string> = new Set<ZodExportName | ZodMethodName>([
  'check',
  'superRefine',
]);

/** Whether a check of this name may rewrite the value: a mutating check or a callback one. */
export function mayRewriteZodValue(name: string): boolean {
  return ZOD_MUTATING_CHECK_NAMES.includes(name) || CALLBACK_CHECK_NAMES.has(name);
}

/** Indexes of the `.check(...)` / `.with(...)` calls carrying an argument that is not a recognized zod call. */
export function getOpaqueCheckIndexes({
  calls,
  constraints,
}: Pick<ZodSchema, 'calls' | 'constraints'>): Array<number> {
  return calls.flatMap((call, index) =>
    isZodCheckMethodName(call.name) &&
    call.node.arguments.length !== constraints.filter((it) => it.call === call).length
      ? [index]
      : [],
  );
}

/**
 * Whether the value may be rewritten between two constraints, or before `to` when `from` is `null`:
 * by a mutating check (`.trim()`), a callback one (`.superRefine(fn)`),
 * or a `.check(...)` argument that is not a zod call, those two also in the constraints' own calls.
 */
export function mayRewriteZodValueBetween(
  schema: Pick<ZodSchema, 'calls' | 'constraints'>,
  from: ZodSchemaConstraint | null,
  to: ZodSchemaConstraint,
): boolean {
  const { constraints } = schema;
  const isInRange = (index: number): boolean =>
    index >= (from?.callIndex ?? 0) && index <= to.callIndex;
  return (
    constraints
      .slice(from ? constraints.indexOf(from) : 0, constraints.indexOf(to))
      .some((it) => ZOD_MUTATING_CHECK_NAMES.includes(it.name)) ||
    constraints.some((it) => isInRange(it.callIndex) && CALLBACK_CHECK_NAMES.has(it.name)) ||
    getOpaqueCheckIndexes(schema).some((index) => isInRange(index))
  );
}
