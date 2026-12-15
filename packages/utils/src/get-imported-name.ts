import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

/** The export a specifier binds: `'default'` for a default import, `null` for a namespace import. */
export function getImportedName(specifier: TSESTree.ImportClause): string | null {
  switch (specifier.type) {
    case AST_NODE_TYPES.ImportDefaultSpecifier:
      return 'default';
    case AST_NODE_TYPES.ImportSpecifier:
      return 'name' in specifier.imported ? specifier.imported.name : specifier.imported.value;
    default:
      return null;
  }
}
