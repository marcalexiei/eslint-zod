// Fails when a published declaration leaks a `@eslint-zod/zod-api` type (see AGENTS.md).
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { LanguageVariant, SyntaxKind } from '@typescript/native/ast';
import { createScanner } from '@typescript/native/ast/scanner';

const DIST_DIRS = [
  'packages/utils/dist',
  'plugins/eslint-plugin-zod/dist',
  'plugins/eslint-plugin-zod-mini/dist',
  'plugins/eslint-plugin-zod-core/dist',
];

/** An import naming `zod-api`, or an `any`, which no published declaration should contain. */
function hasLeak(text: string): boolean {
  const scanner = createScanner(true, LanguageVariant.Standard, text);
  for (let token = scanner.scan(); token !== SyntaxKind.EndOfFile; token = scanner.scan()) {
    if (token === SyntaxKind.AnyKeyword) {
      return true;
    }
    if (token === SyntaxKind.StringLiteral && scanner.getTokenValue().includes('zod-api')) {
      return true;
    }
  }
  return false;
}

const leakingFiles = DIST_DIRS.flatMap((dir) =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.d.mts'))
    .map((file) => path.join(dir, file))
    .filter((file) => hasLeak(readFileSync(file, 'utf8'))),
);

if (leakingFiles.length > 0) {
  process.stderr.write(
    `Published declarations import from zod-api or contain 'any':\n${leakingFiles.join('\n')}\n`,
  );
  process.exitCode = 1;
}
