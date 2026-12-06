import type { ZodExportName } from '@eslint-zod/zod-api';

/** Factories building a record, whose first argument is the key schema. */
export const ZOD_RECORD_FACTORY_NAMES: ReadonlyArray<string> = Object.freeze<
  ReadonlyArray<ZodExportName>
>(['record', 'partialRecord', 'looseRecord']);
