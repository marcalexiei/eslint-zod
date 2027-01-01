import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { ParsedCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';

import type { Settings, SourceCode } from './rule-types.js';
import type { ZodFile } from './zod-file.js';
import { zodImportScope } from './zod-import-scope.js';
import type { ZodImportScope } from './zod-import-scope.js';
import type { ZodSchema } from './zod-schema.js';

/** The outermost call of the last expression statement. */
export const LAST_CALL = 'Program > ExpressionStatement:last-child > CallExpression';

/** The expression of the last statement. */
export function lastExpression(find: ParsedCode['find']): TSESTree.Expression {
  return find<TSESTree.ExpressionStatement>('Program > ExpressionStatement:last-child').expression;
}

/** The parsed code, with its zod side. */
export function read(
  code: string,
  {
    scope = zodImportScope,
    includeTypes = false,
    settings = {},
  }: { scope?: ZodImportScope; includeTypes?: boolean; settings?: Settings } = {},
): Omit<ParsedCode, 'sourceCode'> & { sourceCode: SourceCode; file: ZodFile } {
  const { sourceCode: parsedSourceCode, ...parsed } = parseCode(code);
  const sourceCode = parsedSourceCode as unknown as SourceCode;
  return { ...parsed, sourceCode, file: scope.read({ settings, sourceCode }, { includeTypes }) };
}

/** The schema of `code`'s last call, with `z` imported from `scope`. */
export function readSchema(
  code: string,
  scope: ZodImportScope = zodImportScope,
): ReturnType<typeof read> & { schema: ZodSchema } {
  const imports = `import * as z from '${scope.sources[0]}';`;
  const parsed = read(`${imports}\n${code}`, { scope });
  const schema = parsed.file.getChain(parsed.find<TSESTree.CallExpression>(LAST_CALL));
  if (!schema) {
    throw new Error(`not a schema: ${code}`);
  }
  return {
    ...parsed,
    schema,
    // Drops the import line from the output.
    applyFix: (build) => parsed.applyFix(build)?.slice(imports.length + 1) ?? null,
  };
}
