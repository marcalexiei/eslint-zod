import { parseCode } from '@eslint-zod/tooling/vitest/parse-code';
import type { TSESTree } from '@typescript-eslint/types';
import { describe, expect, it } from 'vitest';

import { getImportedName } from './get-imported-name.js';

describe('getImportedName', () => {
  it.each([
    ["import z from 'm';", 'default'],
    ["import { default as z } from 'm';", 'default'],
    ["import { z } from 'm';", 'z'],
    ["import { z as zod } from 'm';", 'z'],
    ["import { 'z' as zod } from 'm';", 'z'],
    ["import * as z from 'm';", null],
  ])('%s gives %s', (code, name) => {
    const { find } = parseCode(code);
    const declaration = find<TSESTree.ImportDeclaration>('ImportDeclaration');
    expect(getImportedName(declaration.specifiers[0])).toBe(name);
  });
});
