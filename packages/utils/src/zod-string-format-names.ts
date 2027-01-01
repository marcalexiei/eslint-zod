import type { ZodExportName, ZodIsoMemberName } from '@eslint-zod/zod-api';

import { ZOD_STRING_FORMAT_METHODS } from './zod-string-format-methods.js';

/**
 * Every string-format factory, all parsing to `string`, the `iso.*` members included:
 * the ones {@link ZOD_STRING_FORMAT_METHODS} pairs with a chained method, and those that never had one.
 */
export const ZOD_STRING_FORMAT_NAMES = Object.freeze<
  ReadonlyArray<ZodExportName | ZodIsoMemberName>
>([
  ...ZOD_STRING_FORMAT_METHODS.map((it) => it.replacementMethodName),
  'creditCard',
  'hash',
  'hex',
  'hostname',
  'httpUrl',
  'iban',
  'mac',
]);
