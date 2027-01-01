import { ZOD_RECORD_FACTORY_NAMES } from '@eslint-zod/utils';
import type { ZodFile, ZodSchema } from '@eslint-zod/utils';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

/**
 * Whether `schema` is the key schema of a `z.record()`, `z.partialRecord()` or `z.looseRecord()`.
 * A transform on a record key causes data loss, so the trim rules leave it alone.
 *
 * @see https://github.com/marcalexiei/eslint-zod/issues/242
 */
export function isRecordKeySchema({ node }: ZodSchema, file: ZodFile): boolean {
  const { parent } = node;
  return (
    parent.type === AST_NODE_TYPES.CallExpression &&
    parent.arguments.at(0) === node &&
    ZOD_RECORD_FACTORY_NAMES.includes(file.getChain(parent)?.factory ?? '')
  );
}
