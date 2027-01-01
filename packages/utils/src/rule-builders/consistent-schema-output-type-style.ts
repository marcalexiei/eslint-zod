import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import type { OptionsWithDefaults } from '../create-rule-creator.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type SchemaTypeStyle = (typeof ZOD_SCHEMA_TYPE_STYLES)[number];

type MessageIds = 'useInfer' | 'useOutput';

export const ZOD_SCHEMA_TYPE_STYLES = Object.freeze(['infer', 'output'] as const);

export interface ConsistentSchemaOutputTypeStyleOptions {
  style: SchemaTypeStyle;
}

export function buildConsistentSchemaOutputTypeStyleCreate(
  scope: ZodImportScope,
): (
  context: Readonly<RuleContext<MessageIds, [ConsistentSchemaOutputTypeStyleOptions]>>,
  options: Readonly<OptionsWithDefaults<[ConsistentSchemaOutputTypeStyleOptions]>>,
) => RuleListener {
  return function create(context, [{ style }]) {
    // A name in a type position reaches it through either import form.
    const file = scope.read(context, { includeTypes: true });
    if (file.imports.length === 0) {
      return {};
    }

    return {
      TSTypeReference({ typeName }: TSESTree.TSTypeReference): void {
        const isMember = typeName.type === AST_NODE_TYPES.TSQualifiedName;
        const source = file.getImport(isMember ? typeName.left : typeName);
        if (!source || isMember !== (source.name === '*')) {
          return;
        }
        // `z.output` is rewritten as a member; a named `output` as another import of the same module.
        const target = isMember ? typeName.right : typeName;
        const usedStyle = isMember ? typeName.right.name : source.name;
        if ((usedStyle !== 'infer' && usedStyle !== 'output') || usedStyle === style) {
          return;
        }
        const replacement = isMember ? style : file.getExportText(style, typeName, source);
        context.report({
          node: target,
          messageId: style === 'infer' ? 'useInfer' : 'useOutput',
          fix: (fixer) =>
            // `infer` is a keyword, so it cannot stand alone as a type name.
            replacement && (isMember || replacement !== 'infer')
              ? fixer.replaceText(target, replacement)
              : null,
        });
      },
    };
  };
}
